BEGIN;

-- Dados de exemplo realistas para desenvolvimento.
-- Este seed limpa as tabelas de dominio e recria:
-- - usuarios de acesso
-- - cidades e livros de origem
-- - tres familias parcialmente conectadas
-- - pessoas isoladas para associacao futura

TRUNCATE TABLE
  public."Relationships",
  public.pessoas,
  public.livros,
  public.cidades,
  public.usuarios
RESTART IDENTITY CASCADE;

INSERT INTO public.usuarios (id, nome, email, senha, cargo, criado_em)
VALUES
  (1, 'Administrador do Acervo', 'test@test.com', '123', 'ADMIN', CURRENT_TIMESTAMP),
  (2, 'Maria Catalogadora', 'maria.catalogo@circoloveneto.org', '123', 'OPERADOR', CURRENT_TIMESTAMP),
  (3, 'Joao Pesquisador', 'joao.pesquisa@circoloveneto.org', '123', 'PESQUISADOR', CURRENT_TIMESTAMP);

INSERT INTO public.cidades (id, nome_cidade, nome_estado, nome_pais)
VALUES
  (1, 'Treviso', 'Veneto', 'Italia'),
  (2, 'Vicenza', 'Veneto', 'Italia'),
  (3, 'Belluno', 'Veneto', 'Italia'),
  (4, 'Padova', 'Veneto', 'Italia'),
  (5, 'Bento Goncalves', 'Rio Grande do Sul', 'Brasil'),
  (6, 'Caxias do Sul', 'Rio Grande do Sul', 'Brasil'),
  (7, 'Flores da Cunha', 'Rio Grande do Sul', 'Brasil'),
  (8, 'Garibaldi', 'Rio Grande do Sul', 'Brasil'),
  (9, 'Porto Alegre', 'Rio Grande do Sul', 'Brasil'),
  (10, 'Santa Maria', 'Rio Grande do Sul', 'Brasil');

INSERT INTO public.livros (id, usuario_id, titulo, ano, status_digitalizacao, criado_em)
VALUES
  (1, 1, 'Registros Paroquiais de Treviso e Bento Goncalves', 1912, 'DIGITALIZADO', CURRENT_TIMESTAMP),
  (2, 2, 'Livro de Casamentos da Comunidade Italiana de Caxias', 1934, 'DIGITALIZADO', CURRENT_TIMESTAMP),
  (3, 2, 'Memorias Orais da Familia Rinaldi', 1998, 'EM_ANDAMENTO', CURRENT_TIMESTAMP),
  (4, 3, 'Arquivo Civil de Garibaldi', 1947, 'DIGITALIZADO', CURRENT_TIMESTAMP),
  (5, 3, 'Caderno de Pesquisas do Circolo Veneto', 2024, 'EM_REVISAO', CURRENT_TIMESTAMP);

INSERT INTO public.pessoas (
  id,
  usuario_id,
  cidade_nascimento_id,
  cidade_casamento_id,
  livro_id,
  nome_original,
  nome,
  sobrenome,
  data_nascimento,
  data_obito,
  data_casamento,
  data_imigracao,
  sexo,
  observacoes
)
VALUES
  -- Familia Bertotti / Zanetti, com quatro geracoes.
  (1, 1, 1, 1, 1, 'Giovanni Battista Bertotti', 'Giovanni', 'Bertotti', '1864-03-14', '1941-07-19', '1888-11-27', '1891-05-10', 'M', 'Imigrante de Treviso; estabeleceu-se na linha rural de Bento Goncalves.'),
  (2, 1, 2, 1, 1, 'Teresa Zanetti', 'Teresa', 'Zanetti', '1868-08-02', '1950-01-11', '1888-11-27', '1891-05-10', 'F', 'Em alguns registros o sobrenome aparece como Zannetti.'),
  (3, 2, 6, 6, 2, 'Antonio Bertotti', 'Antonio', 'Bertotti', '1892-02-20', '1964-10-12', '1916-06-18', NULL, 'M', 'Filho mais velho de Giovanni e Teresa; agricultor em Caxias do Sul.'),
  (4, 2, 7, 6, 2, 'Maria Sanetti', 'Maria', 'Sanetti', '1897-01-17', '1978-12-01', '1916-06-18', NULL, 'F', 'Esposa de Antonio; possivel variacao familiar de Zanetti.'),
  (5, 1, 6, 5, 1, 'Pietro Bertotti', 'Pietro', 'Bertotti', '1918-04-09', '1991-03-22', '1944-05-06', NULL, 'M', 'Filho de Antonio e Maria.'),
  (6, 1, 5, 5, 1, 'Rosa Bianchi', 'Rosa', 'Bianchi', '1921-07-13', '2002-06-28', '1944-05-06', NULL, 'F', 'Esposa de Pietro; familia ligada a registros de Bento Goncalves.'),
  (7, 1, 5, 9, 5, 'Carlo Bertotti', 'Carlo', 'Bertotti', '1945-12-18', NULL, '1968-09-21', NULL, 'M', 'Mudou-se para Porto Alegre nos anos 1970.'),
  (8, 2, 9, 9, 5, 'Ana Costa', 'Ana', 'Costa', '1949-10-02', NULL, '1968-09-21', NULL, 'F', 'Organizou parte do acervo fotografico da familia.'),
  (9, 1, 9, NULL, 5, 'Marcos Bertotti', 'Marcos', 'Bertotti', '1970-03-03', NULL, NULL, NULL, 'M', 'Bom ponto de partida para testar arvore com ascendentes.'),
  (10, 1, 9, NULL, 5, 'Lucia Bertotti', 'Lucia', 'Bertotti', '1974-09-11', NULL, NULL, NULL, 'F', 'Irma de Marcos; consta como madrinha em registros familiares.'),

  -- Familia Rinaldi / Marchiori, parcialmente contemporanea.
  (11, 3, 3, 3, 3, 'Domenico Rinaldi', 'Domenico', 'Rinaldi', '1881-05-06', '1959-02-12', '1906-04-19', '1909-09-02', 'M', 'Natural de Belluno; citado em memorias orais como carpinteiro.'),
  (12, 3, 4, 3, 3, 'Elisa Marchiori', 'Elisa', 'Marchiori', '1886-12-22', '1968-05-30', '1906-04-19', '1909-09-02', 'F', 'Esposa de Domenico; manteve correspondencia com parentes no Veneto.'),
  (13, 2, 8, 8, 4, 'Vittorio Rinaldi', 'Vittorio', 'Rinaldi', '1911-07-08', '1984-03-27', '1938-10-15', NULL, 'M', 'Filho de Domenico e Elisa; comerciante em Garibaldi.'),
  (14, 2, 8, 8, 4, 'Helena Fontana', 'Helena', 'Fontana', '1916-01-29', '1999-08-17', '1938-10-15', NULL, 'F', 'Esposa de Vittorio; conecta a familia Rinaldi ao ramo Fontana.'),
  (15, 3, 8, 6, 4, 'Beatriz Rinaldi', 'Beatriz', 'Rinaldi', '1940-06-02', NULL, '1962-02-03', NULL, 'F', 'Filha de Vittorio e Helena; mudou-se para Caxias do Sul.'),
  (16, 3, 6, 6, 2, 'Nicolau Moretti', 'Nicolau', 'Moretti', '1938-09-18', NULL, '1962-02-03', NULL, 'M', 'Esposo de Beatriz; seus pais ainda nao foram cadastrados.'),
  (17, 2, 6, NULL, 4, 'Laura Moretti', 'Laura', 'Moretti', '1965-11-05', NULL, NULL, NULL, 'F', 'Filha de Beatriz e Nicolau.'),
  (18, 2, 6, NULL, 4, 'Gustavo Moretti', 'Gustavo', 'Moretti', '1969-04-26', NULL, NULL, NULL, 'M', 'Filho de Beatriz e Nicolau.'),

  -- Familia Fontana / De Luca, nucleo independente.
  (19, 1, 2, 2, 2, 'Enrico Fontana', 'Enrico', 'Fontana', '1890-10-11', '1970-06-04', '1914-01-31', '1913-12-18', 'M', 'Ramo Fontana ainda sem conexao confirmada com Helena Fontana.'),
  (20, 1, 1, 2, 2, 'Clara De Luca', 'Clara', 'De Luca', '1893-02-07', '1976-09-29', '1914-01-31', '1913-12-18', 'F', 'Esposa de Enrico; registros indicam nascimento proximo a Treviso.'),
  (21, 1, 5, 5, 1, 'Renato Fontana', 'Renato', 'Fontana', '1917-05-16', '1995-12-13', '1942-08-22', NULL, 'M', 'Filho de Enrico e Clara.'),
  (22, 2, 7, 5, 2, 'Amelia Sartori', 'Amelia', 'Sartori', '1920-07-09', '2008-01-18', '1942-08-22', NULL, 'F', 'Esposa de Renato; morou em Flores da Cunha.'),
  (23, 2, 5, NULL, 5, 'Paula Fontana', 'Paula', 'Fontana', '1946-03-28', NULL, NULL, NULL, 'F', 'Filha de Renato e Amelia.'),
  (24, 2, 5, NULL, 5, 'Roberto Fontana', 'Roberto', 'Fontana', '1950-08-14', NULL, NULL, NULL, 'M', 'Filho de Renato e Amelia.'),

  -- Pessoas isoladas para associacao futura.
  (25, 3, 10, NULL, 5, 'Isabel Nardi', 'Isabel', 'Nardi', '1982-02-12', NULL, NULL, NULL, 'F', 'Pessoa isolada; possivel conjuge ou descendente a associar em pesquisas futuras.'),
  (26, 3, 6, NULL, 5, 'Mateo Zorzetto', 'Mateo', 'Zorzetto', '1988-06-14', NULL, NULL, NULL, 'M', 'Registro avulso com sobrenome de origem veneta.'),
  (27, 3, 4, NULL, 5, 'Caterina Pavan', 'Caterina', 'Pavan', '1977-09-03', NULL, NULL, NULL, 'F', 'Pessoa sem vinculos cadastrados; origem italiana provavel.'),
  (28, 2, 9, NULL, 5, 'Ricardo Costa', 'Ricardo', 'Costa', '1973-04-22', NULL, NULL, NULL, 'M', 'Possivel parente da familia Costa, ainda nao associado a Ana Costa.'),
  (29, 2, 8, NULL, 5, 'Silvia Marchiori', 'Silvia', 'Marchiori', '1990-12-19', NULL, NULL, NULL, 'F', 'Sobrenome sugere ligacao futura com Elisa Marchiori, ainda nao confirmada.'),
  (30, 1, 5, NULL, 5, 'Lorenzo Bianchi', 'Lorenzo', 'Bianchi', '1962-01-30', NULL, NULL, NULL, 'M', 'Pessoa isolada com sobrenome presente no ramo Bertotti.');

WITH spouse_pairs(person_id, spouse_id) AS (
  VALUES
    (1, 2),
    (3, 4),
    (5, 6),
    (7, 8),
    (11, 12),
    (13, 14),
    (15, 16),
    (19, 20),
    (21, 22)
),
parent_child(parent_id, child_id) AS (
  VALUES
    (1, 3), (2, 3),
    (3, 5), (4, 5),
    (5, 7), (6, 7),
    (5, 10), (6, 10),
    (7, 9), (8, 9),
    (11, 13), (12, 13),
    (13, 15), (14, 15),
    (15, 17), (16, 17),
    (15, 18), (16, 18),
    (19, 21), (20, 21),
    (21, 23), (22, 23),
    (21, 24), (22, 24)
),
sibling_pairs(person_id, sibling_id) AS (
  VALUES
    (7, 10),
    (17, 18),
    (23, 24)
),
relations(person_id, related_person_id, relation_type) AS (
  SELECT person_id, spouse_id, 'SPOUSE' FROM spouse_pairs
  UNION ALL
  SELECT spouse_id, person_id, 'SPOUSE' FROM spouse_pairs
  UNION ALL
  SELECT parent_id, child_id, 'PARENT' FROM parent_child
  UNION ALL
  SELECT child_id, parent_id, 'CHILD' FROM parent_child
  UNION ALL
  SELECT person_id, sibling_id, 'SIBLING' FROM sibling_pairs
  UNION ALL
  SELECT sibling_id, person_id, 'SIBLING' FROM sibling_pairs
)
INSERT INTO public."Relationships" (
  id,
  "personId",
  "relatedPersonId",
  "relationType"
)
SELECT
  md5('SAMPLE_DATA:' || relation_type || ':' || person_id || ':' || related_person_id)::uuid,
  person_id,
  related_person_id,
  relation_type
FROM relations;

SELECT setval(pg_get_serial_sequence('public.usuarios', 'id'), COALESCE((SELECT MAX(id) FROM public.usuarios), 1), true);
SELECT setval(pg_get_serial_sequence('public.cidades', 'id'), COALESCE((SELECT MAX(id) FROM public.cidades), 1), true);
SELECT setval(pg_get_serial_sequence('public.livros', 'id'), COALESCE((SELECT MAX(id) FROM public.livros), 1), true);
SELECT setval(pg_get_serial_sequence('public.pessoas', 'id'), COALESCE((SELECT MAX(id) FROM public.pessoas), 1), true);

COMMIT;
