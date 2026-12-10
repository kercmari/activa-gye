-- 50 lugares publicados sin fotos repetidas (pedido de la dueña, 2026-12-10): 20 con foto del propio lugar y 30 con una foto
-- de la actividad tomada en Ecuador, cada una distinta y del mismo deporte que el lugar. Lugares cuyo deporte no tiene foto libre
-- de Ecuador (gimnasios, natación, ballet) se cambian por otros lugares ocultos. Redefine apply_curated_places() y la aplica.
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
    ('way/1574338686', '/img/lugares/way-1574338686-ec2.webp', '{"kind": "referencial", "author": "César Muñoz/Andes", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Barcelona-Deportivo_Cuenca_(15613106297).jpg"}'::jsonb),
    ('node/4321608182', '/img/lugares/node-4321608182-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:DANZA_FLAMENCA_EN_QUITO_(14989488073).jpg"}'::jsonb),
    ('node/885341315', '/img/lugares/node-885341315-ec2.webp', '{"kind": "referencial", "author": "Jlh249", "license": "CC BY-SA 3.0", "license_url": "https://creativecommons.org/licenses/by-sa/3.0", "source_url": "https://commons.wikimedia.org/wiki/File:Danza_Shuar,_Logro%C3%B1o.JPG"}'::jsonb),
    ('node/5351216871', '/img/lugares/node-13360409319-ec.webp', '{"kind": "referencial", "author": "IguanaGeek", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/80379948@N03/11511273394"}'::jsonb),
    ('way/170227003', '/img/lugares/way-170227003-ec2.webp', '{"kind": "referencial", "author": "https://www.flickr.com/photos/agenciaandes_ec/with/408598600", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Emelec_0_River_1_(1).jpg"}'::jsonb),
    ('way/433174596', '/img/lugares/way-433174596-ec2.webp', '{"kind": "referencial", "author": "TupakAmaruIshkay", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0", "source_url": "https://commons.wikimedia.org/wiki/File:Fiestas_de_Calder%C3%B3n_2009_02.jpg"}'::jsonb),
    ('way/1379211191', '/img/lugares/way-1379211191-ec2.webp', '{"kind": "referencial", "author": "Luis Astudillo C./Andes", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:CAMPEONATO_SUDAMERICANO_DE_BALONCESTO_FEMENINO_ECUADOR_VS_URUGUAY_(14738961408).jpg"}'::jsonb),
    ('way/583540681', '/img/lugares/way-583540681-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:ATP_250_(16271622728).jpg"}'::jsonb),
    ('way/1536683420', '/img/lugares/way-1536683420-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:IRON_MAN_70.3_(28396225610).jpg"}'::jsonb),
    ('way/1352811920', '/img/lugares/way-1352811920-ec2.webp', '{"kind": "referencial", "author": "Hyperba21", "license": "CC BY-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-sa/4.0", "source_url": "https://commons.wikimedia.org/wiki/File:Campeonato_de_Ruta_Ecuador_2022.jpg"}'::jsonb),
    ('node/13360409319', '/img/lugares/node-13360409319-ec2.webp', '{"kind": "referencial", "author": "Medios Públicos EP", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Parque_lineal_de_la_Isla_Trinitaria.jpg"}'::jsonb),
    ('way/1536736049', '/img/lugares/way-1536736049-ec2.webp', '{"kind": "referencial", "author": "Cancillería Ecuador", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Recorrido_en_bicicleta_por_Ambato_(7783285352).jpg"}'::jsonb),
    ('node/4304674820', '/img/lugares/node-4304674820-ec2.webp', '{"kind": "referencial", "author": "Alcaldía de Joseph Cueva (Flickr)", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0/", "source_url": "https://www.flickr.com/photos/45783535@N05/9726173112"}'::jsonb),
    ('way/168981546', '/img/lugares/way-168981546-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:CAMPEONATO_SUDAMERICANO_DE_BALONCESTO_FEMENINO_AMBATO_2014_(14733248530).jpg"}'::jsonb),
    ('way/1431562834', '/img/lugares/way-1431562834-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:EMELEC-SAN_LORENZO_(34959292603).jpg"}'::jsonb),
    ('way/170227004', '/img/lugares/way-170227004-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:EMELEC-UNIVERSIDAD_DE_CHILE_(17053621729).jpg"}'::jsonb),
    ('way/170028251', '/img/lugares/way-170028251-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:CLASICO_DEL_ASTILLERO_(24404058318).jpg"}'::jsonb),
    ('node/13959283544', '/img/lugares/node-13959283544-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:BARCELONA-AUCAS_(30718197064).jpg"}'::jsonb),
    ('way/1437035421', '/img/lugares/way-1437035421-ec2.webp', '{"kind": "referencial", "author": "César Muñoz/Andes", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Emelec-Independiente_(15678394909).jpg"}'::jsonb),
    ('way/170227009', '/img/lugares/way-170227009-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Emelec-Flamengo_(40107537484).jpg"}'::jsonb),
    ('way/1524435389', '/img/lugares/way-1524435389-ec2.webp', '{"kind": "referencial", "author": "MunicipioPinas from Piñas, Ecuador", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Campeonato_Nacional_de_Ecuavoley_en_Pi%C3%B1as_(9916806775).jpg"}'::jsonb),
    ('way/1560230278', '/img/lugares/way-1560230278-ec2.webp', '{"kind": "referencial", "author": "amalavida.tv from Ecuador", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Ama_la_Vida_-_Flickr_-_20131116_150118_(11192187775).jpg"}'::jsonb),
    ('way/599091857', '/img/lugares/way-599091857-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Barcelona-River_Ecuador_(15856361824).jpg"}'::jsonb),
    ('node/10600241605', '/img/lugares/node-10600241605-ec2.webp', '{"kind": "referencial", "author": "amalavida.tv", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Swimming_at_Triathlon_in_Ecuador.jpg"}'::jsonb),
    ('way/35683948', '/img/lugares/way-35683948-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:2016_Ecuador_Open_Quito_Final_08.jpg"}'::jsonb),
    ('way/170224600', '/img/lugares/way-170224600-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:Cl%C3%A1sico_del_Astillero_(16048740221).jpg"}'::jsonb),
    ('way/1525218381', '/img/lugares/way-1525218381-ec2.webp', '{"kind": "referencial", "author": "Agencia de Noticias ANDES", "license": "CC BY-SA 2.0", "license_url": "https://creativecommons.org/licenses/by-sa/2.0", "source_url": "https://commons.wikimedia.org/wiki/File:IRON_MAN_70.3_(28680065885).jpg"}'::jsonb),
    ('way/1447190074', '/img/lugares/way-1447190074-ec2.webp', '{"kind": "referencial", "author": "U.S. Army photo by Spc. Ethan Mccubbins", "license": "Public domain", "license_url": "https://creativecommons.org/publicdomain/mark/1.0/", "source_url": "https://commons.wikimedia.org/wiki/File:USNS_Comfort_Soccer-Volleyball_Tournament_in_Manta,_Ecuador_(9175162).jpg"}'::jsonb),
    ('way/605413729', '/img/lugares/way-605413729-ec2.webp', '{"kind": "referencial", "author": "U.S. Army photo by Spc. Ethan Mccubbins", "license": "Public domain", "license_url": "https://creativecommons.org/publicdomain/mark/1.0/", "source_url": "https://commons.wikimedia.org/wiki/File:USNS_Comfort_Soccer-Volleyball_Tournament_in_Manta,_Ecuador_(9175179).jpg"}'::jsonb),
    ('way/1456406279', '/img/lugares/way-1456406279-ec2.webp', '{"kind": "referencial", "author": "David C. S.", "license": "CC BY-SA 3.0", "license_url": "https://creativecommons.org/licenses/by-sa/3.0", "source_url": "https://commons.wikimedia.org/wiki/File:Vuelta_al_Ecuador_2018,_Tena.jpg"}'::jsonb);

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

-- Etiquetas de deporte corregidas según el nombre del lugar (OpenStreetMap las tenía mal).
delete from public.place_sports ps using public.places p where ps.place_id = p.id and p.osm_id = 'way/429505244';
insert into public.place_sports (place_id, sport_id) select id, 'funcional' from public.places where osm_id = 'way/429505244';
delete from public.place_sports ps using public.places p where ps.place_id = p.id and p.osm_id = 'way/434629844';
insert into public.place_sports (place_id, sport_id) select id, 'funcional' from public.places where osm_id = 'way/434629844';
delete from public.place_sports ps using public.places p where ps.place_id = p.id and p.osm_id = 'way/433929904';
insert into public.place_sports (place_id, sport_id) select id, 'gimnasios' from public.places where osm_id = 'way/433929904';
delete from public.place_sports ps using public.places p where ps.place_id = p.id and p.osm_id = 'node/4304674827';
insert into public.place_sports (place_id, sport_id) select id, 'gimnasios' from public.places where osm_id = 'node/4304674827';
delete from public.place_sports ps using public.places p where ps.place_id = p.id and p.osm_id = 'way/583540681';
insert into public.place_sports (place_id, sport_id) select id, 'otras' from public.places where osm_id = 'way/583540681';
delete from public.place_sports ps using public.places p where ps.place_id = p.id and p.osm_id = 'node/13360409319';
insert into public.place_sports (place_id, sport_id) select id, 'funcional' from public.places where osm_id = 'node/13360409319';
delete from public.place_sports ps using public.places p where ps.place_id = p.id and p.osm_id = 'node/13959283544';
insert into public.place_sports (place_id, sport_id) select id, 'colectivos' from public.places where osm_id = 'node/13959283544';
delete from public.place_sports ps using public.places p where ps.place_id = p.id and p.osm_id = 'way/35683948';
insert into public.place_sports (place_id, sport_id) select id, 'otras' from public.places where osm_id = 'way/35683948';
delete from public.place_sports ps using public.places p where ps.place_id = p.id and p.osm_id = 'way/1447190074';
insert into public.place_sports (place_id, sport_id) select id, 'colectivos' from public.places where osm_id = 'way/1447190074';
