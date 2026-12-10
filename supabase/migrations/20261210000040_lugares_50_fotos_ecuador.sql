-- 50 lugares publicados (pedido de la dueña, 2026-12-10), todos con fotos reales de Ecuador:
-- 20 con foto del propio lugar ('lugar': Mapillary CC BY-SA 4.0 o Wikimedia) y 30 con foto de la actividad tomada en Ecuador
-- ('referencial', se muestra «Foto referencial»; cada foto se usa como máximo 2 veces). Los demás lugares se ocultan, no se borran.
-- Redefine apply_curated_places() (el seed local la llama al final) y la aplica.
create or replace function public.apply_curated_places()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_n integer;
begin
  create temporary table if not exists _curados (osm_id text primary key, photo_url text not null, photo_credit jsonb not null) on commit drop;
  delete from _curados;
  insert into _curados (osm_id, photo_url, photo_credit) values
    ('way/434545840', '/img/lugares/way-434545840-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=168181238454369"}'::jsonb),
    ('node/4298925679', '/img/lugares/node-4298925679-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=1476491649370653"}'::jsonb),
    ('way/1328947173', '/img/lugares/way-1328947173-mly1.webp', '{"kind": "lugar", "author": "kaart_2 (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=160539946669922"}'::jsonb),
    ('way/1529026281', '/img/lugares/way-1529026281-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=891098451747073"}'::jsonb),
    ('node/4286202039', '/img/lugares/node-4286202039-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=281868533668013"}'::jsonb),
    ('way/169856782', '/img/lugares/way-169856782-mly1.webp', '{"kind": "lugar", "author": "kaart_2 (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=6320889761361519"}'::jsonb),
    ('way/1213325689', '/img/lugares/way-1213325689-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=4034570089937159"}'::jsonb),
    ('way/197914050', '/img/lugares/way-197914050-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=370173657745442"}'::jsonb),
    ('way/605413726', '/img/lugares/way-605413726-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=828128571441224"}'::jsonb),
    ('way/429494909', '/img/lugares/way-429494909-mly1.webp', '{"kind": "lugar", "author": "kaart_2 (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=184465420726980"}'::jsonb),
    ('way/429505244', '/img/lugares/way-429505244-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=3931957620175318"}'::jsonb),
    ('way/434629844', '/img/lugares/way-434629844-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=5196260380461770"}'::jsonb),
    ('way/433929904', '/img/lugares/way-433929904-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=305183037840779"}'::jsonb),
    ('way/432585685', '/img/lugares/way-432585685-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=239123111335751"}'::jsonb),
    ('way/434173224', '/img/lugares/way-434173224-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=520532802309643"}'::jsonb),
    ('node/4311473887', '/img/lugares/node-4311473887-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=510210520171976"}'::jsonb),
    ('node/4325536988', '/img/lugares/node-4325536988-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=1629242953936617"}'::jsonb),
    ('node/4304674827', '/img/lugares/node-4304674827-mly1.webp', '{"kind": "lugar", "author": "kaartcam (Mapillary)", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://www.mapillary.com/app/?pKey=3030188687209912"}'::jsonb),
    ('way/35402805', '/img/lugares/way-35402805.webp', '{"kind": "lugar", "author": "Murray Foubister", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Estadio_Monumental_Banco_Pichincha.jpg"}'::jsonb),
    ('way/665820747', '/img/lugares/way-665820747.webp', '{"kind": "lugar", "author": "Darb95", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0", "source_url": "https://commons.wikimedia.org/wiki/File:Estadio_Christian_Benitez.JPG"}'::jsonb),
    ('node/5351216871', '/img/lugares/node-5351216871-ec.webp', '{"kind": "referencial", "author": "amalavida.tv", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/90568910@N02/21978055088"}'::jsonb),
    ('node/4321608182', '/img/lugares/node-4321608182-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/5432205168"}'::jsonb),
    ('node/885341315', '/img/lugares/node-885341315-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/5431596727"}'::jsonb),
    ('node/4291026670', '/img/lugares/node-4291026670-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9726173112"}'::jsonb),
    ('node/7174260919', '/img/lugares/node-7174260919-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/5432206062"}'::jsonb),
    ('way/433174596', '/img/lugares/way-433174596-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9722949267"}'::jsonb),
    ('way/1379211191', '/img/lugares/way-1379211191-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9916996263"}'::jsonb),
    ('way/583540681', '/img/lugares/way-583540681-ec.webp', '{"kind": "referencial", "author": "amalavida.tv", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/90568910@N02/16480961731"}'::jsonb),
    ('way/1536683420', '/img/lugares/way-1536683420-ec.webp', '{"kind": "referencial", "author": "César Muñoz/ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://commons.wikimedia.org/wiki/File:Barcelona-Deportivo_Cuenca_(15613106297).jpg"}'::jsonb),
    ('way/1352811920', '/img/lugares/way-1352811920-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9916789464"}'::jsonb),
    ('node/13360409319', '/img/lugares/node-13360409319-ec.webp', '{"kind": "referencial", "author": "IguanaGeek", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/80379948@N03/11511273394"}'::jsonb),
    ('way/1536736049', '/img/lugares/way-1536736049-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9916918484"}'::jsonb),
    ('node/4304674820', '/img/lugares/node-4311473887-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/5432206472"}'::jsonb),
    ('way/432251310', '/img/lugares/way-605413726-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9916866703"}'::jsonb),
    ('way/605413728', '/img/lugares/way-605413726-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9916866703"}'::jsonb),
    ('way/1379453673', '/img/lugares/way-1379211191-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9916996263"}'::jsonb),
    ('node/13360409312', '/img/lugares/node-5351216871-ec.webp', '{"kind": "referencial", "author": "amalavida.tv", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/90568910@N02/21978055088"}'::jsonb),
    ('node/13959283544', '/img/lugares/way-583540681-ec.webp', '{"kind": "referencial", "author": "amalavida.tv", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/90568910@N02/16480961731"}'::jsonb),
    ('way/1435155255', '/img/lugares/node-13360409319-ec.webp', '{"kind": "referencial", "author": "IguanaGeek", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/80379948@N03/11511273394"}'::jsonb),
    ('node/6828655518', '/img/lugares/way-1536683420-ec.webp', '{"kind": "referencial", "author": "César Muñoz/ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://commons.wikimedia.org/wiki/File:Barcelona-Deportivo_Cuenca_(15613106297).jpg"}'::jsonb),
    ('way/432212434', '/img/lugares/way-1352811920-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9916789464"}'::jsonb),
    ('way/1560230278', '/img/lugares/way-1536736049-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9916918484"}'::jsonb),
    ('node/5864264740', '/img/lugares/portada-gimnasios-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/5257338933"}'::jsonb),
    ('node/10600241605', '/img/lugares/portada-natacion-ec.webp', '{"kind": "referencial", "author": "amalavida.tv", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://commons.wikimedia.org/wiki/File:Swimming_at_Triathlon_in_Ecuador.jpg"}'::jsonb),
    ('way/35683948', '/img/lugares/portada-colectivos-ec.webp', '{"kind": "referencial", "author": "MunicipioPinas", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://commons.wikimedia.org/wiki/File:Campeonato_Nacional_de_Ecuavoley_en_Pi%C3%B1as_(9916806775).jpg"}'::jsonb),
    ('node/4313264819', '/img/lugares/node-4321608182-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/5432205168"}'::jsonb),
    ('node/4319814213', '/img/lugares/node-885341315-ec.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva 2009-2014", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/5431596727"}'::jsonb),
    ('way/1447190074', '/img/lugares/portada-ciclismo-cotopaxi-ec.webp', '{"kind": "referencial", "author": "amalavida.tv", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://commons.wikimedia.org/wiki/File:Ama_la_Vida_-_Flickr_-_20131116_150118_(11192187775).jpg"}'::jsonb),
    ('way/1548647759', '/img/lugares/portada-funcional-trinitaria-ec.webp', '{"kind": "referencial", "author": "Medios Públicos EP", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://commons.wikimedia.org/wiki/File:Parque_lineal_de_la_Isla_Trinitaria.jpg"}'::jsonb),
    ('way/1456406279', '/img/lugares/portada-ciclismo-ruta-ec.webp', '{"kind": "referencial", "author": "Hyperba21", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "source_url": "https://commons.wikimedia.org/wiki/File:Campeonato_de_Ruta_Ecuador_2022.jpg"}'::jsonb);

  update public.places p
     set published = false, updated_at = now()
   where p.source = 'osm' and p.published and not exists (select 1 from _curados c where c.osm_id = p.osm_id);

  update public.places p
     set published = true, photo_url = c.photo_url, photo_credit = c.photo_credit, updated_at = now()
    from _curados c
   where p.osm_id = c.osm_id;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke all on function public.apply_curated_places() from public, anon, authenticated;

select public.apply_curated_places();
