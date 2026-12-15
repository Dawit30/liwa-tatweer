-- Live catalogue: every product needs a slug (the app's id, sent to place_order),
-- and the sample rows get seed photos (freely licensed, credits in PHOTOS.md).
-- Data only, plus two column defaults; safe to re-run.

alter table public.products alter column slug set default 'p-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
alter table public.farms    alter column slug set default 'f-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);

update public.products set slug = default where slug is null;
update public.farms    set slug = default where slug is null;

update public.farms f set cover_image_url = v.url
  from (values
    ('nakhla-farm', 'https://commons.wikimedia.org/wiki/Special:FilePath/Palm_trees_around_Dhafeer_Fort%2C_Liwa_01.jpg?width=800'),
    ('al-sidra-honey', 'https://commons.wikimedia.org/wiki/Special:FilePath/Apiary_259F.JPG?width=800'),
    ('wadi-greens', 'https://commons.wikimedia.org/wiki/Special:FilePath/Leaf-Lettuce-field.jpg?width=800')
  ) v(slug, url)
 where f.slug = v.slug and f.cover_image_url is null;

update public.products p set image_url = v.url
  from (values
    ('khalas-dates', 'https://commons.wikimedia.org/wiki/Special:FilePath/Dattes_deglet_from_Biskra.jpg?width=800'),
    ('sukkari-dates', 'https://commons.wikimedia.org/wiki/Special:FilePath/Dattes_Ftimi.JPG?width=800'),
    ('date-syrup', 'https://commons.wikimedia.org/wiki/Special:FilePath/Rub-libyan-syrup.JPG?width=800'),
    ('palm-basket', 'https://commons.wikimedia.org/wiki/Special:FilePath/Palm_Frond_Basket.jpg?width=800'),
    ('sidr-honey', 'https://commons.wikimedia.org/wiki/Special:FilePath/Honey_from_jar.jpg?width=800'),
    ('samar-honey', 'https://commons.wikimedia.org/wiki/Special:FilePath/Runny_hunny.jpg?width=800'),
    ('herb-bundle', 'https://commons.wikimedia.org/wiki/Special:FilePath/Fresh_mint_leaves.jpg?width=800'),
    ('salad-box', 'https://commons.wikimedia.org/wiki/Special:FilePath/Starr-170627-0207-Lactuca_sativa-variety_of_salad_greens_in_rows-Hydroponics_Greenhouse_Sand_Island-Midway_Atoll_%2836319966221%29.jpg?width=800')
  ) v(slug, url)
 where p.slug = v.slug and p.image_url is null;
