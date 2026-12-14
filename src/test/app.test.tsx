import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminDashboard } from '../components/admin/AdminDashboard';
import { PublicViewer } from '../components/viewer/PublicViewer';
import { AppProvider, useApp } from '../context/AppContext';
import { createInitialAppState } from '../data/defaultState';
import { loadLocalState } from '../services/dataService';
import {
  buildStateFromPortalSnapshot,
  sanitizeForRtdb,
} from '../services/firebaseService';
import {
  calcPercentage,
  formatCurrency,
  formatQuantity,
  isBannerScheduleActive,
  parseQuantityInput,
} from '../utils/formatters';
import { applyContributorDeltaToCategories } from '../utils/collectionSync';
import {
  buildCategoryWiseReportCsv,
  buildContributorsCsv,
  buildFullAdminReportCsv,
} from '../utils/exportCsv';

describe('Formatters & Banner Scheduling', () => {
  it('formats Indian, Standard, and Compact currency accurately', () => {
    expect(formatCurrency(150000, 'indian', 'en')).toBe('₹1,50,000');
    expect(formatCurrency(150000, 'standard', 'en')).toBe('₹150,000');
    expect(formatCurrency(150000, 'compact', 'ml')).toBe('₹1.50 ലക്ഷം');
    expect(formatCurrency(150000, 'compact', 'en')).toBe('₹1.50 L');
  });

  it('computes safe bounded percentages', () => {
    expect(calcPercentage(750000, 1500000)).toBe(50);
    expect(calcPercentage(2000000, 1500000)).toBe(100);
    expect(calcPercentage(100, 0)).toBe(0);
  });

  it('parses and formats half quantities cleanly (1/2, 1 1/2, 0.5)', () => {
    expect(parseQuantityInput('1/2')).toBe(0.5);
    expect(parseQuantityInput('1 1/2')).toBe(1.5);
    expect(parseQuantityInput('½')).toBe(0.5);
    expect(parseQuantityInput('0.5')).toBe(0.5);
    expect(parseQuantityInput('10')).toBe(10);
    expect(parseQuantityInput('-1')).toBeNull();

    expect(formatQuantity(0.5)).toBe('1/2');
    expect(formatQuantity(1.5)).toBe('1 1/2');
    expect(formatQuantity(315.5, 'indian')).toBe('315 1/2');
    expect(formatQuantity(100, 'indian')).toBe('100');

    expect(parseQuantityInput('1/4')).toBe(0.25);
    expect(parseQuantityInput('3/4')).toBe(0.75);
    expect(parseQuantityInput('2 3/4')).toBe(2.75);
    expect(parseQuantityInput('¼')).toBe(0.25);
    expect(parseQuantityInput('¾')).toBe(0.75);

    expect(formatQuantity(0.25)).toBe('1/4');
    expect(formatQuantity(0.75)).toBe('3/4');
    expect(formatQuantity(2.75, 'indian')).toBe('2 3/4');
  });

  it('respects banner activation and schedule window', () => {
    const state = createInitialAppState();
    const banner = { ...state.published.banner };
    expect(isBannerScheduleActive(banner, new Date('2026-12-05T12:00:00Z'))).toBe(true);

    banner.scheduleEnabled = true;
    banner.scheduleStart = '2026-12-06T00:00:00Z';
    banner.scheduleEnd = '2026-12-10T00:00:00Z';
    expect(isBannerScheduleActive(banner, new Date('2026-12-05T12:00:00Z'))).toBe(false);
    expect(isBannerScheduleActive(banner, new Date('2026-12-07T12:00:00Z'))).toBe(true);

    banner.isActive = false;
    expect(isBannerScheduleActive(banner, new Date('2026-12-07T12:00:00Z'))).toBe(false);
  });
});

describe('Malayalam-friendly PublicViewer', () => {
  it('renders unified mixed viewer with Malayalam labels and load-based units without separate language windows', () => {
    const state = createInitialAppState();

    const { container } = render(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={state.contributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    expect(container.querySelector('header')).toBeNull();
    // Contributors list shows full name (no ellipsis truncate) & count in one-per-line rows
    const firstDonorName = screen.getByText('അബ്ദുൽ റഹ്മാൻ ഹാജി (ചുണ്ടമണ്ണ)');
    expect(firstDonorName).toBeInTheDocument();
    expect(firstDonorName.className).not.toContain('truncate');
    expect(screen.getByText('100 ചാക്ക്')).toBeInTheDocument();
    expect(screen.queryByText('₹42,000')).not.toBeInTheDocument();
    expect(screen.queryByText('ആദ്യ ഘട്ട ഫൗണ്ടേഷനായി 100 ചാക്ക് സിമന്റ്')).not.toBeInTheDocument();

    expect(screen.getAllByText('ചുണ്ടമണ്ണ മഹല്ല് ഭവന നിർമ്മാണ പദ്ധതി').length).toBeGreaterThan(0);
    expect(screen.getAllByText('നമ്മുടെ കൂട്ടായ്മയിൽ ഒരു ഭവനം').length).toBeGreaterThan(0);
    expect(screen.getAllByText('ആകെ ലക്ഷ്യം').length).toBeGreaterThan(0);
    expect(screen.getAllByText('ഇതുവരെ സമാഹരിച്ചത്').length).toBeGreaterThan(0);
    expect(screen.getByText('ഇനി സമാഹരിക്കേണ്ടത്')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Quick sections' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Call Committee Organizer' })
    ).toBeInTheDocument();
    expect(screen.queryByText('പദ്ധതി ആമുഖം')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Viewer Language' })).not.toBeInTheDocument();
    expect(screen.getAllByText(/ലോഡ് \(Load\)/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/₹0 \//)).not.toBeInTheDocument();
    expect(screen.queryByText(/ബാങ്ക് & യു\.പി\.ഐ വിവരങ്ങൾ/)).not.toBeInTheDocument();
    expect(screen.queryByText('IFSC')).not.toBeInTheDocument();
    expect(screen.queryByText('UPI ID')).not.toBeInTheDocument();
    expect(
      screen.getByText('Irshadul Anam Mahallu Committee, Chundamanna')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Chundamanna, Nellikuth P.O, Manjeri, Malappuram Dist, Keralam')
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();
  });

  it('hides deactivated sections without deleting project or contributor records', () => {
    const state = createInitialAppState();
    const modifiedBundle = {
      ...state.published,
      sections: state.published.sections.map((s) =>
        s.sectionKey === 'contributor_list' ? { ...s, isActive: false } : s
      ),
    };

    render(
      <MemoryRouter>
        <PublicViewer
          bundle={modifiedBundle}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={state.contributors}
          lang="ml"
          onChangeLanguage={() => {}}
        />
      </MemoryRouter>
    );

    expect(screen.queryByRole('heading', { name: 'സംഭാവന നൽകിയവർ' })).not.toBeInTheDocument();
    expect(state.contributors.length).toBe(12);
    expect(state.categories.length).toBe(7);
  });

  it('applies donor display masking without mutating original contributor names', () => {
    const state = createInitialAppState();
    const maskedBundle = {
      ...state.published,
      settings: {
        ...state.published.settings,
        showContributorNames: false,
      },
    };

    render(
      <MemoryRouter>
        <PublicViewer
          bundle={maskedBundle}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={state.contributors}
          lang="ml"
          onChangeLanguage={() => {}}
        />
      </MemoryRouter>
    );

    expect(screen.queryByText('അബ്ദുൽ റഹ്മാൻ ഹാജി (ചുണ്ടമണ്ണ)')).not.toBeInTheDocument();
    expect(screen.getAllByText('അഭ്യുദയകാംക്ഷി').length).toBeGreaterThan(0);
    expect(state.contributors[0].contributorName).toBe('അബ്ദുൽ റഹ്മാൻ ഹാജി (ചുണ്ടമണ്ണ)');
  });

  it('highlights fully completed or budget-covered material categories with colorful completed UI', () => {
    const state = createInitialAppState();
    const updatedCategories = state.categories.map((c) =>
      c.id === 'cat-cement'
        ? { ...c, collectedQty: c.targetQty, collectedAmount: c.estimatedBudget }
        : c
    );

    render(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={updatedCategories}
          contributors={state.contributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    expect(screen.getByText('പൂർത്തിയായി')).toBeInTheDocument();
    expect(screen.getByText('ബജറ്റ് പൂർണ്ണമായി ലഭിച്ചു')).toBeInTheDocument();
  });

  it('highlights collected total in bold and rolls amount live on update while keeping target/percentage/remaining quiet', async () => {
    const state = createInitialAppState();
    const { rerender } = render(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={state.contributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    const spotlight = screen.getByTestId('collected-amount-spotlight');
    expect(spotlight.className).toContain('font-black');
    expect(spotlight).toHaveTextContent('₹9,23,200');

    const increasedCategories = state.categories.map((c) =>
      c.id === 'cat-cash' ? { ...c, collectedAmount: c.collectedAmount + 50000 } : c
    );

    rerender(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={increasedCategories}
          contributors={state.contributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    expect(screen.getByTestId('collected-delta-badge')).toHaveTextContent('+₹50,000');
    await waitFor(
      () => {
        expect(screen.getByTestId('collected-amount-spotlight')).toHaveTextContent('₹9,73,200');
      },
      { timeout: 2500 }
    );
  });
});

describe('Admin Dashboard Navigation & Auth', () => {
  it('logs in and displays all required dashboard navigation groups and items', async () => {
    localStorage.clear();
    sessionStorage.clear();

    render(
      <AppProvider>
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      </AppProvider>
    );

    const passInput = screen.getByPlaceholderText('Enter 2026');
    fireEvent.change(passInput, { target: { value: '2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In to Admin' }));

    expect(await screen.findByText('DASHBOARD')).toBeInTheDocument();
    expect(screen.getByText('PROJECT MANAGEMENT')).toBeInTheDocument();
    expect(screen.getByText('VIEWER PAGE MANAGEMENT')).toBeInTheDocument();
    expect(screen.getByText('GENERAL SETTINGS')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Banner Settings' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page Layout Manager' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Preview & Publish' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /SAVE AS DRAFT/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /PUBLISH CHANGES/i })).toBeInTheDocument();
  });

  it('isolates draft edits from published state until PUBLISH CHANGES is clicked', async () => {
    localStorage.clear();
    sessionStorage.clear();

    const DraftPublishHarness = () => {
      const { state, updateDraftSection, saveAsDraft, publishChanges, discardDraftChanges } =
        useApp();
      const draftProgress = state.draft.sections.find(
        (s) => s.sectionKey === 'collection_progress'
      );
      const publishedProgress = state.published.sections.find(
        (s) => s.sectionKey === 'collection_progress'
      );
      return (
        <div>
          <span data-testid="draft-title">{draftProgress?.titleMl}</span>
          <span data-testid="published-title">{publishedProgress?.titleMl}</span>
          <span data-testid="dirty-flag">{String(state.hasUnpublishedChanges)}</span>
          <button
            type="button"
            onClick={() =>
              updateDraftSection('collection_progress', {
                titleMl: 'പുതിയ പുരോഗതി',
                titleEn: 'New Progress',
              })
            }
          >
            Edit Draft
          </button>
          <button type="button" onClick={saveAsDraft}>
            Save Draft
          </button>
          <button type="button" onClick={discardDraftChanges}>
            Discard Draft
          </button>
          <button type="button" onClick={publishChanges}>
            Publish
          </button>
        </div>
      );
    };

    render(
      <AppProvider>
        <DraftPublishHarness />
      </AppProvider>
    );

    expect(screen.getByTestId('dirty-flag')).toHaveTextContent('false');
    fireEvent.click(screen.getByRole('button', { name: 'Edit Draft' }));
    expect(screen.getByTestId('draft-title')).toHaveTextContent('പുതിയ പുരോഗതി');
    expect(screen.getByTestId('published-title')).toHaveTextContent('ആകെ സമാഹരണ പുരോഗതി');
    expect(screen.getByTestId('dirty-flag')).toHaveTextContent('true');

    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    expect(screen.getByTestId('published-title')).toHaveTextContent('ആകെ സമാഹരണ പുരോഗതി');

    fireEvent.click(screen.getByRole('button', { name: 'Discard Draft' }));
    expect(screen.getByTestId('draft-title')).toHaveTextContent('ആകെ സമാഹരണ പുരോഗതി');
    expect(screen.getByTestId('dirty-flag')).toHaveTextContent('false');

    fireEvent.click(screen.getByRole('button', { name: 'Edit Draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    await waitFor(() =>
      expect(screen.getByTestId('published-title')).toHaveTextContent('പുതിയ പുരോഗതി')
    );
    expect(screen.getByTestId('dirty-flag')).toHaveTextContent('false');
  });

  it('allows creating a load-based material category without an individual unit price', async () => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('cmh_local_admin_session', 'true');

    render(
      <AppProvider>
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      </AppProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Material Categories' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Material Category' }));

    const nameInput = screen.getByPlaceholderText(
      'e.g. ചെങ്കല്ല് / Bricks or സിമന്റ് (Cement)'
    );
    fireEvent.change(nameInput, { target: { value: 'കരിങ്കല്ല് (Granite)' } });
    fireEvent.click(screen.getByRole('button', { name: 'ലോഡ് (Load)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Category' }));

    expect(await screen.findByText('കരിങ്കല്ല് (Granite)')).toBeInTheDocument();
  });

  it('allows searching, editing, and removing contributors from the Admin list', async () => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('cmh_local_admin_session', 'true');

    render(
      <AppProvider>
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      </AppProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Contributors' }));
    const searchInput = screen.getByPlaceholderText(
      'Search contributor name, note, or material...'
    );
    fireEvent.change(searchInput, { target: { value: 'UAE' } });

    expect(screen.getAllByText('ചുണ്ടമണ്ണ പ്രവാസി കൂട്ടായ്മ (UAE)').length).toBeGreaterThan(0);

    // Edit contributor via modal
    fireEvent.click(screen.getAllByRole('button', { name: /Edit/i })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Edit Contributor' });
    const donorInput = within(dialog).getByPlaceholderText('Name in Malayalam or English');
    fireEvent.change(donorInput, { target: { value: 'ചുണ്ടമണ്ണ പ്രവാസി കൂട്ടായ്മ (Updated)' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Contributor' }));

    fireEvent.change(searchInput, { target: { value: 'Updated' } });
    expect(
      await screen.findAllByText('ചുണ്ടമണ്ണ പ്രവാസി കൂട്ടായ്മ (Updated)')
    ).not.toHaveLength(0);

    // Remove contributor with confirmation
    fireEvent.click(screen.getAllByRole('button', { name: /Remove/i })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Confirm' })[0]);

    await waitFor(() => {
      expect(
        screen.queryByText('ചുണ്ടമണ്ണ പ്രവാസി കൂട്ടായ്മ (Updated)')
      ).not.toBeInTheDocument();
    });
  });

  it('edits all public texts and adjusts section size, horizontal alignment, and up/down vertical alignment', async () => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('cmh_local_admin_session', 'true');

    render(
      <AppProvider>
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      </AppProvider>
    );

    // 1. Edit public page texts in Language & Public Texts
    fireEvent.click(screen.getByRole('button', { name: 'Language & Public Texts' }));
    expect(screen.getByText('All Public Page Texts & Typography')).toBeInTheDocument();
    const labelSearch = screen.getByPlaceholderText('Search label...');
    fireEvent.change(labelSearch, { target: { value: 'call_button_label' } });
    const callInput = screen.getByDisplayValue('വിളിക്കുക');
    fireEvent.change(callInput, { target: { value: 'ഇപ്പോൾ വിളിക്കുക' } });
    expect(screen.getByDisplayValue('ഇപ്പോൾ വിളിക്കുക')).toBeInTheDocument();

    // 2. Adjust size and horizontal + up/down vertical alignment in Display Customisation
    fireEvent.click(screen.getByRole('button', { name: 'Display Customisation' }));
    fireEvent.click(screen.getByRole('button', { name: 'Increase section font size' }));
    fireEvent.click(screen.getByRole('button', { name: 'Up' }));
    fireEvent.click(screen.getByRole('button', { name: 'Right' }));

    // 3. Verify applied on PublicViewer
    const state = createInitialAppState();
    const customizedBundle = {
      ...state.published,
      sections: state.published.sections.map((s) =>
        s.sectionKey === 'collection_progress'
          ? {
              ...s,
              fontSize: 'xl' as const,
              headingAlignment: 'right' as const,
              verticalAlign: 'top' as const,
              verticalPadding: 'spacious' as const,
            }
          : s
      ),
      translations: {
        ...state.published.translations,
        call_button_label: {
          ...state.published.translations.call_button_label,
          textMl: 'ഇപ്പോൾ വിളിക്കുക',
          textEn: 'ഇപ്പോൾ വിളിക്കുക',
        },
      },
    };

    const { container } = render(
      <MemoryRouter>
        <PublicViewer
          bundle={customizedBundle}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={state.contributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    const progressSection = container.querySelector('#section-collection_progress');
    expect(progressSection?.className).toContain('pt-4 pb-16');
    expect(progressSection?.className).toContain('text-base sm:text-xl');
    expect(screen.getByText('ഇപ്പോൾ വിളിക്കുക')).toBeInTheDocument();
  });

  it('supports adding 1/2 (half) quantities for any category in Admin and displaying 1/2 in PublicViewer', async () => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('cmh_local_admin_session', 'true');

    render(
      <AppProvider>
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      </AppProvider>
    );

    // 1. Quick-add + 1/2 to Cement category directly from Material Categories
    fireEvent.click(screen.getByRole('button', { name: 'Material Categories' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 1/2 to സിമന്റ്' }));
    expect(await screen.findByText(/315 1\/2 \/ 450/)).toBeInTheDocument();

    // 2. Add a contributor donating 1/2 bag cement in Contributors module
    fireEvent.click(screen.getByRole('button', { name: 'Contributors' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Contributor' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Contributor' });
    fireEvent.change(within(dialog).getByPlaceholderText('Name in Malayalam or English'), {
      target: { value: 'ഹസൻ ഹാജി' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /Set Quantity .* to 1\/2/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Contributor' }));

    expect(await screen.findAllByText(/1\/2 ചാക്ക്/)).not.toHaveLength(0);

    // 3. Verify 1/2 displays cleanly in PublicViewer (contributor row + material card)
    const state = createInitialAppState();
    const halfCategories = state.categories.map((c) =>
      c.id === 'cat-cement' ? { ...c, collectedQty: 315.5 } : c
    );
    const halfContributors = [
      {
        id: 'con-half',
        categoryId: 'cat-cement',
        contributorName: 'ഹസൻ ഹാജി',
        isAnonymous: false,
        quantity: 0.5,
        amount: 210,
        noteMl: '',
        noteEn: '',
        contributedAt: '2026-12-06T08:00:00.000Z',
        isVerified: true,
        syncedToCategory: true,
        createdAt: '2026-12-06T08:00:00.000Z',
      },
      ...state.contributors,
    ];

    render(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={halfCategories}
          contributors={halfContributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    expect(screen.getAllByText('1/2 ചാക്ക്').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/315 1\/2/).length).toBeGreaterThan(0);
  });
});

describe('Donor Display Settings, Section Ordering & Migrations', () => {
  it('renders sections in custom sortOrder when reordered', () => {
    const state = createInitialAppState();
    const reordered = {
      ...state.published,
      sections: state.published.sections.map((s) => {
        if (s.sectionKey === 'contributor_list') return { ...s, sortOrder: 3 };
        if (s.sectionKey === 'live_materials') return { ...s, sortOrder: 5 };
        return s;
      }),
    };

    const { container } = render(
      <MemoryRouter>
        <PublicViewer
          bundle={reordered}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={state.contributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    const contribEl = container.querySelector('#section-contributor_list');
    const materialsEl = container.querySelector('#section-live_materials');
    expect(contribEl).not.toBeNull();
    expect(materialsEl).not.toBeNull();
    // DOCUMENT_POSITION_FOLLOWING (4) means materialsEl comes AFTER contribEl
    expect(contribEl!.compareDocumentPosition(materialsEl!)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it('filters anonymous donors, sorts by highest, and supports View All search modal', () => {
    const state = createInitialAppState();
    const customBundle = {
      ...state.published,
      settings: {
        ...state.published.settings,
        donorSettings: {
          ...state.published.settings.donorSettings,
          showAnonymous: false,
          sortBy: 'highest' as const,
          maxDisplayCount: 2,
          showViewAll: true,
        },
      },
    };

    render(
      <MemoryRouter>
        <PublicViewer
          bundle={customBundle}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={state.contributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    // Anonymous donors excluded from display
    expect(screen.queryByText('പേര് വെളിപ്പെടുത്താത്ത സഹോദരൻ')).not.toBeInTheDocument();

    // View All button appears with count of non-anonymous donors (10)
    const viewAllBtn = screen.getByRole('button', {
      name: /എല്ലാ സംഭാവകരെയും കാണുക/i,
    });
    fireEvent.click(viewAllBtn);

    const searchBox = screen.getByPlaceholderText('പേര് അല്ലെങ്കിൽ വിഭാഗം തിരയുക...');
    fireEvent.change(searchBox, { target: { value: 'UAE' } });
    const modal = searchBox.closest('div.fixed') as HTMLElement;
    expect(within(modal).getByText('ചുണ്ടമണ്ണ പ്രവാസി കൂട്ടായ്മ (UAE)')).toBeInTheDocument();
  });

  it('migrates legacy localStorage state cleanly on loadLocalState', () => {
    localStorage.clear();
    const legacy = createInitialAppState();
    legacy.published.sections = legacy.published.sections.map((s) =>
      s.sectionKey === 'project_intro'
        ? { ...s, isActive: true, isVisible: true }
        : s.sectionKey === 'footer'
          ? { ...s, titleMl: 'Old Footer', descriptionMl: '' }
          : s
    );
    localStorage.setItem('chundamanna_mahallu_fund_state_v2', JSON.stringify(legacy));

    const migrated = loadLocalState();
    const intro = migrated.published.sections.find((s) => s.sectionKey === 'project_intro');
    const footer = migrated.published.sections.find((s) => s.sectionKey === 'footer');
    const bricks = migrated.categories.find((c) => c.id === 'cat-bricks');

    expect(intro?.isActive).toBe(false);
    expect(footer?.titleMl).toBe('Irshadul Anam Mahallu Committee, Chundamanna');
    expect(footer?.descriptionMl).toBe(
      'Chundamanna, Nellikuth P.O, Manjeri, Malappuram Dist, Keralam'
    );
    expect(bricks?.unitMl).toBe('ലോഡ് (Load)');
    expect(bricks?.hasUnitPrice).toBe(false);
  });

  it('sanitizes undefined fields for Firebase RTDB and builds state from Firebase snapshot', () => {
    const cleaned = sanitizeForRtdb({
      name: 'സിമന്റ്',
      optionalNote: undefined,
      nested: [{ a: 1, b: undefined }],
    });
    expect(cleaned).toEqual({
      name: 'സിമന്റ്',
      nested: [{ a: 1 }],
    });
    expect('optionalNote' in cleaned).toBe(false);

    const base = createInitialAppState();
    const portalSnapshot = {
      projectInfo: { ...base.projectInfo, targetAmount: 2000000 },
      categories: Object.fromEntries(base.categories.map((c) => [c.id, c])),
      contributors: Object.fromEntries(base.contributors.map((c) => [c.id, c])),
      published: base.published,
      draft: {
        ...base.draft,
        banner: { ...base.draft.banner, headingMl: 'Firebase Draft Banner' },
      },
    };

    const publicViewState = buildStateFromPortalSnapshot(portalSnapshot, false);
    expect(publicViewState.projectInfo.targetAmount).toBe(2000000);
    // Unauthenticated viewer does not receive draft overrides
    expect(publicViewState.draft.banner.headingMl).toBe(base.published.banner.headingMl);

    const adminViewState = buildStateFromPortalSnapshot(portalSnapshot, true);
    expect(adminViewState.draft.banner.headingMl).toBe('Firebase Draft Banner');
    expect(adminViewState.hasUnpublishedChanges).toBe(true);
  });

  it('does not resurrect fallback contributors when all donors are deleted from an initialized Firebase snapshot and injects missing RTDB keys as id', () => {
    const base = createInitialAppState();
    const emptyContributorsPortal = {
      projectInfo: base.projectInfo,
      categories: Object.fromEntries(base.categories.map((c) => [c.id, c])),
      contributors: undefined,
      published: base.published,
    };

    const emptyState = buildStateFromPortalSnapshot(emptyContributorsPortal, true);
    expect(emptyState.contributors).toEqual([]);

    const keyMappedPortal = {
      projectInfo: base.projectInfo,
      published: base.published,
      contributors: {
        '-PushKey123': {
          categoryId: 'cat-cement',
          contributorName: 'അലി',
          isAnonymous: false,
          quantity: 1,
          amount: 0,
          noteMl: '',
          noteEn: '',
          contributedAt: '2026-12-06T08:00:00.000Z',
          isVerified: true,
          createdAt: '2026-12-06T08:00:00.000Z',
        },
      },
    };

    const mappedState = buildStateFromPortalSnapshot(keyMappedPortal, true);
    expect(mappedState.contributors).toHaveLength(1);
    expect(mappedState.contributors[0].id).toBe('-PushKey123');
  });

  it('automatically updates category collecting list and total collection when adding, editing, or deleting donors', async () => {
    const base = createInitialAppState();
    const donorHalf = {
      id: 'con-sync-1',
      categoryId: 'cat-cement',
      contributorName: 'ബഷീർ',
      isAnonymous: false,
      quantity: 0.5,
      amount: 0,
      noteMl: '',
      noteEn: '',
      contributedAt: '2026-12-06T09:00:00.000Z',
      isVerified: true,
      syncedToCategory: true,
      createdAt: '2026-12-06T09:00:00.000Z',
    };

    const afterAdd = applyContributorDeltaToCategories(
      base.categories,
      undefined,
      donorHalf,
      '2026-12-06T09:00:00.000Z'
    );
    const cementAfterAdd = afterAdd.categories.find((c) => c.id === 'cat-cement');
    expect(cementAfterAdd?.collectedQty).toBe(315.5);
    expect(cementAfterAdd?.collectedAmount).toBe(132510);

    const donorEdited = { ...donorHalf, quantity: 2 };
    const afterEdit = applyContributorDeltaToCategories(
      afterAdd.categories,
      donorHalf,
      donorEdited,
      '2026-12-06T09:05:00.000Z'
    );
    const cementAfterEdit = afterEdit.categories.find((c) => c.id === 'cat-cement');
    expect(cementAfterEdit?.collectedQty).toBe(317);
    expect(cementAfterEdit?.collectedAmount).toBe(133140);

    const afterDelete = applyContributorDeltaToCategories(
      afterEdit.categories,
      donorEdited,
      undefined,
      '2026-12-06T09:10:00.000Z'
    );
    const cementAfterDelete = afterDelete.categories.find((c) => c.id === 'cat-cement');
    expect(cementAfterDelete?.collectedQty).toBe(315);
    expect(cementAfterDelete?.collectedAmount).toBe(132300);

    // End-to-end UI check inside AdminDashboard
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('cmh_local_admin_session', 'true');

    render(
      <AppProvider>
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      </AppProvider>
    );

    expect(screen.getByText('₹9,23,200')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Contributors' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Contributor' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Contributor' });
    fireEvent.change(within(dialog).getByPlaceholderText('Name in Malayalam or English'), {
      target: { value: 'സലിം പി' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /Set Quantity .* to 1\/2/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Contributor' }));

    // Overview & Material Categories reflect +1/2 bag Cement (+₹210) automatically
    fireEvent.click(screen.getByRole('button', { name: 'Overview' }));
    expect(await screen.findByText('₹9,23,410')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Material Categories' }));
    expect(await screen.findByText(/315 1\/2 \/ 450/)).toBeInTheDocument();
  });

  it('shows donors contribution toward total collected amount on the public view page and respects display toggles', () => {
    const state = createInitialAppState();
    const { rerender } = render(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={state.contributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    expect(screen.queryByTestId('donors-to-total-summary')).not.toBeInTheDocument();

    const sectionDonorSummary = screen.getByTestId('contributors-section-total');
    expect(sectionDonorSummary).toHaveTextContent('₹6,94,550');

    // Individual donor amounts remain hidden until showAmounts is turned on
    expect(screen.queryByText('₹42,000')).not.toBeInTheDocument();

    // Turning on showAmounts reveals individual donor monetary values (including computed qty*unitPrice)
    // and turning off showDonorTotal hides the donor-total summary bars
    const toggledBundle = {
      ...state.published,
      settings: {
        ...state.published.settings,
        donorSettings: {
          ...state.published.settings.donorSettings,
          showAmounts: true,
          showDonorTotal: false,
        },
      },
    };

    rerender(
      <MemoryRouter>
        <PublicViewer
          bundle={toggledBundle}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={state.contributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    expect(screen.getByText('₹42,000')).toBeInTheDocument();
    expect(screen.queryByTestId('donors-to-total-summary')).not.toBeInTheDocument();
    expect(screen.queryByTestId('contributors-section-total')).not.toBeInTheDocument();
  });

  it('includes previously added unsynced contributors in category counts, total collected spotlight, and remaining without double-counting', () => {
    const state = createInitialAppState();
    const unsyncedExistingDonor = {
      id: 'con-1765000001',
      categoryId: 'cat-cement',
      contributorName: 'ഹമീദ് എം',
      isAnonymous: false,
      quantity: 100,
      amount: 0,
      noteMl: '',
      noteEn: '',
      contributedAt: '2026-12-06T12:00:00.000Z',
      isVerified: true,
      createdAt: '2026-12-06T12:00:00.000Z',
    };

    const alreadySyncedDonor = {
      id: 'con-1765000002',
      categoryId: 'cat-cash',
      contributorName: 'റഷീദ്',
      isAnonymous: false,
      quantity: 1,
      amount: 5000,
      noteMl: '',
      noteEn: '',
      contributedAt: '2026-12-06T12:05:00.000Z',
      isVerified: true,
      syncedToCategory: true,
      createdAt: '2026-12-06T12:05:00.000Z',
    };

    render(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={[unsyncedExistingDonor, alreadySyncedDonor, ...state.contributors]}
          lang="ml"
        />
      </MemoryRouter>
    );

    // 9,23,200 + (100 * 420 = 42,000) = 9,65,200 (alreadySyncedDonor is NOT double-counted)
    expect(screen.getByTestId('collected-amount-spotlight')).toHaveTextContent('₹9,65,200');
    // Remaining = 15,00,000 - 9,65,200 = 5,34,800
    expect(screen.getByText('₹5,34,800')).toBeInTheDocument();
    // Cement category collected qty = 315 + 100 = 415
    expect(screen.getAllByText(/415/).length).toBeGreaterThan(0);

    // Editing an unsynced donor adds its edited value once without subtracting from base category
    const edited = applyContributorDeltaToCategories(
      state.categories,
      unsyncedExistingDonor,
      { ...unsyncedExistingDonor, quantity: 110, syncedToCategory: true },
      '2026-12-06T12:10:00.000Z'
    );
    const updatedCement = edited.categories.find((c) => c.id === 'cat-cement');
    expect(updatedCement?.collectedQty).toBe(425);
    expect(updatedCement?.collectedAmount).toBe(178500);
  });

  it('includes an edited default contributor (e.g. con-5 changed to Bricks 3 loads) in Bricks 13 1/2 total', () => {
    const state = createInitialAppState();
    const bricksOnlyCategories = state.categories.map((c) =>
      c.id === 'cat-bricks'
        ? { ...c, targetQty: 13, collectedQty: 2.5, collectedAmount: 22500, unitPrice: 9000 }
        : { ...c, collectedQty: 0, collectedAmount: 0 }
    );

    const bricksContributors = [
      {
        id: 'con-5',
        categoryId: 'cat-bricks',
        contributorName: 'കുഞ്ഞിമൂസ ഹാജി ഫാമിലി',
        isAnonymous: false,
        quantity: 3,
        amount: 27000,
        noteMl: '',
        noteEn: '',
        contributedAt: '2026-12-05T06:00:00.000Z',
        isVerified: true,
        createdAt: '2026-12-05T06:00:00.000Z',
      },
      {
        id: 'con-1796532573260',
        categoryId: 'cat-bricks',
        contributorName: 'മാനു ഹാജി',
        isAnonymous: false,
        quantity: 8,
        amount: 72000,
        noteMl: '',
        noteEn: '',
        contributedAt: '2026-12-06T04:49:33.260Z',
        isVerified: true,
        createdAt: '2026-12-06T04:49:33.260Z',
      },
      {
        id: 'con-1796532613173',
        categoryId: 'cat-bricks',
        contributorName: 'ഹനീഫ KM',
        isAnonymous: false,
        quantity: 2.5,
        amount: 22500,
        noteMl: '',
        noteEn: '',
        contributedAt: '2026-12-06T04:50:13.173Z',
        isVerified: true,
        syncedToCategory: true,
        createdAt: '2026-12-06T04:50:13.173Z',
      },
    ];

    render(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={bricksOnlyCategories}
          contributors={bricksContributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    // 2.5 (stored synced) + 8 (unsynced) + 3 (edited con-5) = 13 1/2 loads, ₹1,21,500
    expect(screen.getByTestId('collected-amount-spotlight')).toHaveTextContent('₹1,21,500');
    expect(screen.getAllByText(/13 1\/2/).length).toBeGreaterThan(0);
    expect(screen.getByText('പൂർത്തിയായി')).toBeInTheDocument();
  });

  it('never shows public collected amount less than recorded verified donors even when stored category amount trails syncedToCategory donors', () => {
    const state = createInitialAppState();
    const staleCategories = state.categories.map((c) =>
      c.id === 'cat-bricks'
        ? { ...c, targetQty: 13, collectedQty: 3.5, collectedAmount: 31500, unitPrice: 9000 }
        : { ...c, collectedQty: 0, collectedAmount: 0 }
    );

    const contributors = [
      {
        id: 'con-5',
        categoryId: 'cat-bricks',
        contributorName: 'കുഞ്ഞിമൂസ ഹാജി ഫാമിലി',
        isAnonymous: false,
        quantity: 3,
        amount: 27000,
        noteMl: '',
        noteEn: '',
        contributedAt: '2026-12-05T06:00:00.000Z',
        isVerified: true,
        syncedToCategory: true,
        createdAt: '2026-12-05T06:00:00.000Z',
      },
      {
        id: 'con-sync-part',
        categoryId: 'cat-bricks',
        contributorName: 'ഹനീഫ KM',
        isAnonymous: false,
        quantity: 3.5,
        amount: 31500,
        noteMl: '',
        noteEn: '',
        contributedAt: '2026-12-06T04:50:13.173Z',
        isVerified: true,
        syncedToCategory: true,
        createdAt: '2026-12-06T04:50:13.173Z',
      },
      {
        id: 'con-unsync-part',
        categoryId: 'cat-bricks',
        contributorName: 'മാനു ഹാജി',
        isAnonymous: false,
        quantity: 7,
        amount: 63000,
        noteMl: '',
        noteEn: '',
        contributedAt: '2026-12-06T04:49:33.260Z',
        isVerified: true,
        createdAt: '2026-12-06T04:49:33.260Z',
      },
    ];

    render(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={staleCategories}
          contributors={contributors}
          lang="ml"
        />
      </MemoryRouter>
    );

    expect(screen.getByTestId('collected-amount-spotlight')).toHaveTextContent('₹1,21,500');
    expect(screen.getAllByText(/13 1\/2/).length).toBeGreaterThan(0);
  });

  it('supports marking contributors as paid when adding or ticking them in the Admin list, and identifies paid contributors on PublicViewer', async () => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('cmh_local_admin_session', 'true');

    render(
      <AppProvider>
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      </AppProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Contributors' }));

    // 1. Add contributor who paid while adding (tick Paid option in adding dialog)
    fireEvent.click(screen.getByRole('button', { name: 'Add Contributor' }));
    let dialog = screen.getByRole('dialog', { name: 'Edit Contributor' });
    fireEvent.change(within(dialog).getByPlaceholderText('Name in Malayalam or English'), {
      target: { value: 'Paid Donor One' },
    });
    const paidCheckbox = within(dialog).getByRole('checkbox', { name: /Paid/i });
    expect(paidCheckbox).not.toBeChecked();
    fireEvent.click(paidCheckbox);
    expect(paidCheckbox).toBeChecked();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Contributor' }));

    // 2. Add contributor who offered first (leave Paid unticked)
    fireEvent.click(screen.getByRole('button', { name: 'Add Contributor' }));
    dialog = screen.getByRole('dialog', { name: 'Edit Contributor' });
    fireEvent.change(within(dialog).getByPlaceholderText('Name in Malayalam or English'), {
      target: { value: 'Offered Donor Two' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Contributor' }));

    // Filter by Paid should show Paid Donor One and hide Offered Donor Two
    const statusFilter = screen.getByLabelText('Filter contributors by payment status');
    fireEvent.change(statusFilter, { target: { value: 'paid' } });
    expect(screen.getAllByText('Paid Donor One').length).toBeGreaterThan(0);
    expect(screen.queryByText('Offered Donor Two')).not.toBeInTheDocument();

    // Switch to Offered filter and tick-mark Offered Donor Two directly in the list
    fireEvent.change(statusFilter, { target: { value: 'offered' } });
    const markButtons = screen.getAllByRole('button', { name: 'Mark Offered Donor Two as paid' });
    fireEvent.click(markButtons[0]);

    // After ticking Paid, Offered Donor Two moves out of the Offered filter and appears under Paid
    await waitFor(() => {
      expect(screen.queryByText('Offered Donor Two')).not.toBeInTheDocument();
    });
    fireEvent.change(statusFilter, { target: { value: 'paid' } });
    expect(screen.getAllByText('Offered Donor Two').length).toBeGreaterThan(0);

    // 3. Verify PublicViewer renders paid identification colour & badge only for paid contributors
    const state = createInitialAppState();
    const paidContributor = {
      ...state.contributors[0],
      id: 'con-paid-viewer',
      contributorName: 'പെയ്ഡ് ഡോണർ',
      isPaid: true,
    };
    const offeredContributor = {
      ...state.contributors[1],
      id: 'con-offered-viewer',
      contributorName: 'ഓഫർ ചെയ്ത ഡോണർ',
      isPaid: false,
    };

    render(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={[paidContributor, offeredContributor]}
          lang="ml"
        />
      </MemoryRouter>
    );

    const rows = screen.getAllByTestId('contributor-row');
    const paidRow = rows.find((r) => r.textContent?.includes('പെയ്ഡ് ഡോണർ'));
    const offeredRow = rows.find((r) => r.textContent?.includes('ഓഫർ ചെയ്ത ഡോണർ'));

    expect(paidRow).toHaveAttribute('data-paid', 'true');
    expect(paidRow?.className).toContain('bg-emerald-50');
    expect(within(paidRow!).getByTestId('contributor-paid-badge')).toHaveTextContent('നൽകി');

    expect(offeredRow).toHaveAttribute('data-paid', 'false');
    expect(offeredRow?.className).not.toContain('border-l-emerald-600');
    expect(within(offeredRow!).queryByTestId('contributor-paid-badge')).not.toBeInTheDocument();

    const paidCashBox = screen.getByTestId('paid-cash-box');
    expect(paidCashBox).toHaveTextContent('ലഭിച്ച ക്യാഷ്');
    expect(paidCashBox).toHaveTextContent('₹42,000');
  });

  it('supports custom donations not tied to any category, 1/4 & 3/4 quick fractions, and admin CSV export', async () => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('cmh_local_admin_session', 'true');

    const createObjectUrlSpy = vi.fn(() => 'blob:mock-csv');
    const revokeObjectUrlSpy = vi.fn();
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectUrlSpy,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectUrlSpy,
      configurable: true,
      writable: true,
    });

    render(
      <AppProvider>
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      </AppProvider>
    );

    // 1. Admin top bar Export button triggers download cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Export report' }));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);

    // 2. Add a 1/4 fraction donation and a Custom Donation (not for any category)
    fireEvent.click(screen.getByRole('button', { name: 'Contributors' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Contributor' }));
    let dialog = screen.getByRole('dialog', { name: 'Edit Contributor' });
    fireEvent.change(within(dialog).getByPlaceholderText('Name in Malayalam or English'), {
      target: { value: 'Quarter Donor' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /Set Quantity .* to 1\/4/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Contributor' }));
    expect(screen.getAllByText(/1\/4 ചാക്ക്/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Add Contributor' }));
    dialog = screen.getByRole('dialog', { name: 'Edit Contributor' });
    fireEvent.change(within(dialog).getByPlaceholderText('Name in Malayalam or English'), {
      target: { value: 'Custom Fund Donor' },
    });
    fireEvent.change(within(dialog).getByLabelText('Contributor Category'), {
      target: { value: '' },
    });
    const amountInput = within(dialog).getByRole('spinbutton');
    fireEvent.change(amountInput, { target: { value: '5000' } });
    fireEvent.click(within(dialog).getByRole('checkbox', { name: /Paid/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Contributor' }));

    // Export CSV inside Contributors module also triggers download
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(2);

    // Overview total includes 1/4 Cement (+₹105) + ₹5,000 Custom Donation = ₹9,28,305
    fireEvent.click(screen.getByRole('button', { name: 'Overview' }));
    expect(await screen.findByText('₹9,28,305')).toBeInTheDocument();

    // Verify CSV content helper includes Custom Donation, 1/4, and Paid status
    const state = createInitialAppState();
    const customContributor = {
      id: 'con-custom-1',
      categoryId: '',
      contributorName: 'Custom Fund Donor',
      isAnonymous: false,
      quantity: 0,
      amount: 5000,
      noteMl: 'General plumbing help',
      noteEn: 'General plumbing help',
      contributedAt: '2026-12-14T10:00:00.000Z',
      isVerified: true,
      isPaid: true,
      createdAt: '2026-12-14T10:00:00.000Z',
    };
    const quarterContributor = {
      ...state.contributors[0],
      id: 'con-quarter-1',
      contributorName: 'Quarter Donor',
      quantity: 0.25,
      amount: 0,
      isPaid: false,
    };

    const contributorsCsv = buildContributorsCsv(
      [customContributor, quarterContributor],
      state.categories
    );
    expect(contributorsCsv).toContain('Custom Donation');
    expect(contributorsCsv).toContain('5000');
    expect(contributorsCsv).toContain('Paid');
    expect(contributorsCsv).toContain('1/4');

    const fullCsv = buildFullAdminReportCsv(
      state.projectInfo,
      state.categories,
      [customContributor, quarterContributor, ...state.contributors]
    );
    expect(fullCsv).toContain('PROJECT SUMMARY');
    expect(fullCsv).toContain('CATEGORY SUMMARY (ALL CATEGORIES)');
    expect(fullCsv).toContain('CATEGORY-WISE CONTRIBUTORS BREAKDOWN');
    expect(fullCsv).toContain('ALL CONTRIBUTORS BASE');
    expect(fullCsv).toContain('CATEGORY: സിമന്റ്');
    expect(fullCsv).toContain('CATEGORY: Custom Donations (No Category)');

    const categoryCsv = buildCategoryWiseReportCsv(state.categories, [
      customContributor,
      quarterContributor,
    ]);
    expect(categoryCsv).toContain('CATEGORY SUMMARY (ALL CATEGORIES)');
    expect(categoryCsv).toContain('Quarter Donor');
    expect(categoryCsv).toContain('Custom Fund Donor');

    // Export CSV inside Material Categories also triggers download
    fireEvent.click(screen.getByRole('button', { name: 'Material Categories' }));
    fireEvent.click(screen.getByRole('button', { name: 'Export categories and contributors' }));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(3);

    // Verify PublicViewer includes custom donation in total collected, paid cash, and Custom Donations filter tab
    const viewer = render(
      <MemoryRouter>
        <PublicViewer
          bundle={state.published}
          projectInfo={state.projectInfo}
          categories={state.categories}
          contributors={[customContributor, quarterContributor]}
          lang="ml"
        />
      </MemoryRouter>
    );

    const viewerScope = within(viewer.container);
    expect(viewerScope.getByTestId('paid-cash-box')).toHaveTextContent('₹5,000');
    fireEvent.click(viewerScope.getByRole('button', { name: 'പ്രത്യേക സംഭാവനകൾ' }));
    expect(viewerScope.getByText('Custom Fund Donor')).toBeInTheDocument();
    expect(viewerScope.queryByText('Quarter Donor')).not.toBeInTheDocument();
    anchorClickSpy.mockRestore();
  });
});
