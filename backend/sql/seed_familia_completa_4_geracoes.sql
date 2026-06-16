BEGIN;

-- Seed idempotente para testar quatro geracoes completas:
-- bisavos -> avos -> pais -> pessoa central.
--
-- A pessoa ideal para buscar na arvore depois de executar o script e:
--   Beatriz TesteQuatroGeracoes

-- Remove somente uma execucao anterior deste seed. As relacoes sao removidas
-- automaticamente por ON DELETE CASCADE.
DELETE FROM public.pessoas
WHERE observacoes LIKE '[SEED_4_GERACOES]%';

INSERT INTO public.pessoas (
  id,
  nome,
  sobrenome,
  data_nascimento,
  data_obito,
  sexo,
  observacoes
)
VALUES
  -- Geracao 1: oito bisavos
  (910001, 'Giuseppe', 'TesteQuatroGeracoes', '1874-02-11', '1951-08-03', 'M', '[SEED_4_GERACOES] Bisavo paterno do ramo Bianchi'),
  (910002, 'Rosa',     'TesteQuatroGeracoes', '1878-06-24', '1958-11-19', 'F', '[SEED_4_GERACOES] Bisavo paterna do ramo Bianchi'),
  (910003, 'Antonio',  'TesteQuatroGeracoes', '1876-09-08', '1949-01-17', 'M', '[SEED_4_GERACOES] Bisavo paterno do ramo Conti'),
  (910004, 'Elena',    'TesteQuatroGeracoes', '1880-04-15', '1962-07-21', 'F', '[SEED_4_GERACOES] Bisavo paterna do ramo Conti'),
  (910005, 'Vittorio', 'TesteQuatroGeracoes', '1875-12-03', '1953-05-09', 'M', '[SEED_4_GERACOES] Bisavo materno do ramo Rossi'),
  (910006, 'Teresa',   'TesteQuatroGeracoes', '1879-03-28', '1960-10-14', 'F', '[SEED_4_GERACOES] Bisavo materna do ramo Rossi'),
  (910007, 'Lorenzo',  'TesteQuatroGeracoes', '1877-07-19', '1956-02-23', 'M', '[SEED_4_GERACOES] Bisavo materno do ramo Ferraro'),
  (910008, 'Lucia',    'TesteQuatroGeracoes', '1882-01-30', '1964-09-11', 'F', '[SEED_4_GERACOES] Bisavo materna do ramo Ferraro'),

  -- Geracao 2: quatro avos
  (910009, 'Carlo',    'TesteQuatroGeracoes', '1902-05-18', '1980-03-12', 'M', '[SEED_4_GERACOES] Avo paterno'),
  (910010, 'Maria',    'TesteQuatroGeracoes', '1905-08-27', '1988-06-06', 'F', '[SEED_4_GERACOES] Avo paterna'),
  (910011, 'Paolo',    'TesteQuatroGeracoes', '1904-11-09', '1983-04-25', 'M', '[SEED_4_GERACOES] Avo materno'),
  (910012, 'Giulia',   'TesteQuatroGeracoes', '1907-02-16', '1991-12-01', 'F', '[SEED_4_GERACOES] Avo materna'),

  -- Geracao 3: pais
  (910013, 'Marco',    'TesteQuatroGeracoes', '1932-04-12', '2007-10-18', 'M', '[SEED_4_GERACOES] Pai'),
  (910014, 'Sofia',    'TesteQuatroGeracoes', '1936-09-05', NULL,         'F', '[SEED_4_GERACOES] Mae'),

  -- Geracao 4: pessoa central
  (910015, 'Beatriz',  'TesteQuatroGeracoes', '1965-07-22', NULL,         'F', '[SEED_4_GERACOES] Pessoa central para teste');

-- Casais. Cada casal e gravado nos dois sentidos, como faz a API.
WITH couples(person_id, spouse_id) AS (
  VALUES
    (910001, 910002),
    (910003, 910004),
    (910005, 910006),
    (910007, 910008),
    (910009, 910010),
    (910011, 910012),
    (910013, 910014)
),
spouse_relations(person_id, related_person_id) AS (
  SELECT person_id, spouse_id FROM couples
  UNION ALL
  SELECT spouse_id, person_id FROM couples
)
INSERT INTO public."Relationships" (
  id,
  "personId",
  "relatedPersonId",
  "relationType"
)
SELECT
  md5('SEED_4_GERACOES:SPOUSE:' || person_id || ':' || related_person_id)::uuid,
  person_id,
  related_person_id,
  'SPOUSE'
FROM spouse_relations;

-- Vinculos pai/mae -> filho. Para cada vinculo PARENT tambem e criado o
-- vinculo inverso CHILD, seguindo o comportamento da API.
WITH parent_child(parent_id, child_id) AS (
  VALUES
    -- Bisavos para avos
    (910001, 910009),
    (910002, 910009),
    (910003, 910010),
    (910004, 910010),
    (910005, 910011),
    (910006, 910011),
    (910007, 910012),
    (910008, 910012),

    -- Avos para pais
    (910009, 910013),
    (910010, 910013),
    (910011, 910014),
    (910012, 910014),

    -- Pais para pessoa central
    (910013, 910015),
    (910014, 910015)
),
relations(person_id, related_person_id, relation_type) AS (
  SELECT parent_id, child_id, 'PARENT' FROM parent_child
  UNION ALL
  SELECT child_id, parent_id, 'CHILD' FROM parent_child
)
INSERT INTO public."Relationships" (
  id,
  "personId",
  "relatedPersonId",
  "relationType"
)
SELECT
  md5('SEED_4_GERACOES:' || relation_type || ':' || person_id || ':' || related_person_id)::uuid,
  person_id,
  related_person_id,
  relation_type
FROM relations;

-- Como o seed usa IDs explicitos, mantem a sequence da identidade acima do
-- maior ID existente para evitar conflitos em cadastros posteriores.
SELECT setval(
  pg_get_serial_sequence('public.pessoas', 'id'),
  GREATEST((SELECT MAX(id) FROM public.pessoas), 1),
  true
);

COMMIT;
