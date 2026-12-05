-- ============================================================================
-- Seed Data for Chundamanna Mahallu House Construction Fund
-- ============================================================================

insert into public.project_info (
  id, title_ml, title_en, heading_ml, heading_en,
  intro_ml, intro_en, details_ml, details_en,
  location_ml, location_en, target_amount,
  bank_name, account_number, ifsc_code, upi_id,
  whatsapp_number, whatsapp_message_ml, whatsapp_message_en,
  organizer_name_ml, organizer_name_en, organizer_phone
) values (
  'main',
  'ചുണ്ടമണ്ണ മഹല്ല് ഭവന നിർമ്മാണ പദ്ധതി',
  'Chundamanna Mahallu House Construction Fund',
  'നമ്മുടെ കൂട്ടായ്മയിൽ ഒരു ഭവനം',
  'A Home Built Together by Our Community',
  'ചുണ്ടമണ്ണ മഹല്ലിലെ നിർദ്ധന കുടുംബത്തിന് സുരക്ഷിതമായ ഒരു ഭവനം ഒരുക്കുക എന്ന മഹത്തായ ലക്ഷ്യത്തോടെ നാം കൈകോർക്കുന്നു. ഓരോ ചെറിയ സഹായവും ഒരു കുടുംബത്തിന്റെ സ്വപ്നത്തിന് വെളിച്ചമാകും.',
  'Together as the Chundamanna Mahallu community, we are building a safe and dignified home for a deserving family. Every single contribution—cash or construction materials—brings this dream closer to reality.',
  'പദ്ധതി പൂർണ്ണമായും മഹല്ല് കമ്മിറ്റിയുടെ മേൽനോട്ടത്തിൽ സുതാര്യമായാണ് നടപ്പിലാക്കുന്നത്. നിർമ്മാണ സാമഗ്രികളായോ പണമായോ സംഭാവനകൾ നൽകാവുന്നതാണ്. ഓരോ സംഭാവനയും തത്സമയം ഈ പേജിൽ പുതുക്കപ്പെടും.',
  'This project is transparently supervised by the Chundamanna Mahallu Committee. Contributions can be made either as building materials or financial donations, and every verified contribution is updated live on this page.',
  'ചുണ്ടമണ്ണ മഹല്ല്, കേരളം',
  'Chundamanna Mahallu, Kerala',
  1500000,
  '',
  '',
  '',
  '',
  '919876543210',
  'അസ്സലാമു അലൈക്കും, ചുണ്ടമണ്ണ മഹല്ല് ഭവന നിർമ്മാണ പദ്ധതിയിലേക്ക് സംഭാവന നൽകാൻ ഞാൻ ആഗ്രഹിക്കുന്നു.',
  'Assalamu Alaikum, I would like to contribute to the Chundamanna Mahallu House Construction Fund.',
  'ചുണ്ടമണ്ണ മഹല്ല് ഭവന നിർമ്മാണ കമ്മിറ്റി',
  'Chundamanna Mahallu Housing Committee',
  '+91 98765 43210'
) on conflict (id) do nothing;

-- Sample Material Categories
insert into public.material_categories (
  slug, name_ml, name_en, unit_ml, unit_en,
  target_qty, collected_qty, unit_price, estimated_budget, collected_amount,
  display_order, is_active, icon
) values
  ('cement', 'സിമന്റ്', 'Cement', 'ചാക്ക്', 'Bags', 450, 310, 420, 189000, 130200, 1, true, 'layers'),
  ('steel', 'കമ്പി (സ്റ്റീൽ)', 'TMT Steel Bars', 'കിലോ', 'Kg', 2500, 1750, 72, 180000, 126000, 2, true, 'wrench'),
  ('laterite-bricks', 'ചെങ്കല്ല് / ഇഷ്ടിക', 'Laterite & Bricks', 'എണ്ണം', 'Nos', 6000, 4200, 45, 270000, 189000, 3, true, 'brick'),
  ('m-sand', 'എം-സാൻഡ് & മെറ്റൽ', 'M-Sand & Aggregate', 'ലോഡ്', 'Loads', 24, 15, 7500, 180000, 112500, 4, true, 'truck'),
  ('roofing', 'മേൽക്കൂര & മരപ്പണി', 'Roofing & Timber', 'ച.അടി', 'Sq.Ft', 1100, 520, 220, 242000, 114400, 5, true, 'home'),
  ('electrical-plumbing', 'വയറിംഗ് & പ്ലംബിംഗ്', 'Electrical & Plumbing', 'സെറ്റ്', 'Sets', 100, 48, 1250, 125000, 60000, 6, true, 'zap'),
  ('general-fund', 'പണമായും ലേബർ ഫണ്ടും', 'Cash & Labour Fund', 'യൂണിറ്റ്', 'Units', 314, 198, 1000, 314000, 198000, 7, true, 'coins')
on conflict (slug) do nothing;

-- Viewer Settings (draft & published)
insert into public.viewer_settings (stage) values ('draft'), ('published')
on conflict (stage) do nothing;

-- Banner Settings (draft & published)
insert into public.banner_settings (stage) values ('draft'), ('published')
on conflict (stage) do nothing;

-- Default 9 Viewer Sections for both draft and published
do $$
declare
  v_stage text;
begin
  foreach v_stage in array array['draft', 'published'] loop
    insert into public.viewer_sections (
      stage, section_key, title_ml, title_en, subtitle_ml, subtitle_en,
      description_ml, description_en, is_active, is_visible, sort_order,
      background_color, text_color, font_size, heading_alignment, card_style, display_style
    ) values
      (v_stage, 'hero_banner', 'പ്രധാന ബാനർ', 'Hero Banner', 'നമ്മുടെ കൂട്ടായ്മയിൽ ഒരു ഭവനം', 'A Home Built Together', '', '', true, true, 1, '#064e3b', '#ffffff', 'lg', 'center', 'elevated', 'overlay'),
      (v_stage, 'project_intro', 'പദ്ധതി ആമുഖം', 'Project Introduction', '', '', '', '', false, false, 2, '#ffffff', '#1c1917', 'md', 'left', 'soft', 'standard'),
      (v_stage, 'collection_progress', 'ആകെ സമാഹരണ പുരോഗതി', 'Overall Collection Progress', '', '', '', '', true, true, 3, '#f0fdf4', '#14532d', 'lg', 'center', 'elevated', 'highlight'),
      (v_stage, 'live_materials', 'തത്സമയ നിർമ്മാണ സാമഗ്രികൾ', 'Live Material Updates', '', '', '', '', true, true, 4, '#ffffff', '#1c1917', 'md', 'left', 'elevated', 'carousel'),
      (v_stage, 'contributor_list', 'സംഭാവന നൽകിയവർ', 'Category-wise Contributor List', '', '', '', '', true, true, 5, '#fafaf9', '#1c1917', 'md', 'left', 'outlined', 'list'),
      (v_stage, 'collection_summary', 'ആകെ സമാഹരണ സംഗ്രഹം', 'Total Collection Summary', '', '', '', '', true, true, 6, '#ffffff', '#1c1917', 'md', 'left', 'elevated', 'table'),
      (v_stage, 'donate_whatsapp', 'സംഭാവന നൽകാം', 'Donate Through WhatsApp', '', '', '', '', true, true, 7, '#065f46', '#ffffff', 'lg', 'center', 'elevated', 'cta'),
      (v_stage, 'project_info', 'പദ്ധതി വിവരങ്ങൾ', 'Project Information', '', '', '', '', true, true, 8, '#fafaf9', '#1c1917', 'md', 'left', 'soft', 'cards'),
      (v_stage, 'footer', 'Irshadul Anam Mahallu Committee, Chundamanna', 'Irshadul Anam Mahallu Committee, Chundamanna', '', '', 'Chundamanna, Nellikuth P.O, Manjeri, Malappuram Dist, Keralam', 'Chundamanna, Nellikuth P.O, Manjeri, Malappuram Dist, Keralam', true, true, 9, '#1c1917', '#f5f5f4', 'sm', 'center', 'flat', 'minimal')
    on conflict (stage, section_key) do nothing;
  end loop;
end $$;

-- Default Editable Translations
do $$
declare
  v_stage text;
begin
  foreach v_stage in array array['draft', 'published'] loop
    insert into public.viewer_translations (stage, translation_key, text_ml, text_en, category) values
      (v_stage, 'project_title', 'ചുണ്ടമണ്ണ മഹല്ല് ഭവന നിർമ്മാണ പദ്ധതി', 'Chundamanna Mahallu House Construction Fund', 'header'),
      (v_stage, 'main_heading', 'നമ്മുടെ കൂട്ടായ്മയിൽ ഒരു ഭവനം', 'A Home Built Together by Our Community', 'hero'),
      (v_stage, 'target_label', 'ആകെ ലക്ഷ്യം', 'Target', 'progress'),
      (v_stage, 'collected_label', 'ഇതുവരെ സമാഹരിച്ചത്', 'Collected', 'progress'),
      (v_stage, 'remaining_label', 'ഇനി സമാഹരിക്കേണ്ടത്', 'Remaining', 'progress'),
      (v_stage, 'live_update_badge', 'തത്സമയ വിവരങ്ങൾ', 'Live Updates', 'general'),
      (v_stage, 'materials_label', 'നിർമ്മാണ സാമഗ്രികൾ', 'Materials', 'materials'),
      (v_stage, 'contributors_label', 'സംഭാവന നൽകിയവർ', 'Contributors', 'contributors'),
      (v_stage, 'donate_button', 'സംഭാവന നൽകാം', 'Donate Now', 'cta'),
      (v_stage, 'last_updated_label', 'അവസാനമായി പുതുക്കിയത്', 'Last Updated', 'general'),
      (v_stage, 'view_all_contributors', 'എല്ലാ സംഭാവകരെയും കാണുക', 'View All Contributors', 'contributors'),
      (v_stage, 'anonymous_donor', 'അഭ്യുദയകാംക്ഷി', 'Well-wisher', 'contributors'),
      (v_stage, 'estimated_budget_label', 'കണക്കാക്കിയ തുക', 'Estimated Budget', 'materials'),
      (v_stage, 'whatsapp_cta_button', 'വാട്സ്ആപ്പ് വഴി സംഭാവന നൽകുക', 'Donate via WhatsApp', 'cta')
    on conflict (stage, translation_key) do nothing;
  end loop;
end $$;
