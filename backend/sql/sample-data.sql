BEGIN;

TRUNCATE TABLE
  public."Relationships",
  public.pessoas,
  public.livros,
  public.cidades,
  public.usuarios
RESTART IDENTITY CASCADE;

INSERT INTO public.usuarios (id, nome, email, senha, cargo, criado_em)
VALUES
  (1, 'Usuario Teste', 'test@test.com', '123', 'ADMIN', CURRENT_TIMESTAMP),
  (2, 'Maria Catalogadora', 'maria.catalogo@test.com', '123', 'OPERADOR', CURRENT_TIMESTAMP);

INSERT INTO public.cidades (id, nome_cidade, nome_estado, nome_pais)
VALUES
  (1, 'Treviso', 'Veneto', 'Italia'),
  (2, 'Vicenza', 'Veneto', 'Italia'),
  (3, 'Bento Goncalves', 'Rio Grande do Sul', 'Brasil'),
  (4, 'Caxias do Sul', 'Rio Grande do Sul', 'Brasil'),
  (5, 'Flores da Cunha', 'Rio Grande do Sul', 'Brasil'),
  (6, 'Porto Alegre', 'Rio Grande do Sul', 'Brasil');

INSERT INTO public.livros (id, usuario_id, titulo, ano, status_digitalizacao, criado_em)
VALUES
  (1, 1, 'Registro Paroquial da Familia Bertotti', 1987, 'DIGITALIZADO', CURRENT_TIMESTAMP),
  (2, 2, 'Memorias da Imigracao Zanetti', 1998, 'EM_ANDAMENTO', CURRENT_TIMESTAMP),
  (3, 1, 'Batismos da Comunidade Italiana de Caxias do Sul', 1915, 'DIGITALIZADO', CURRENT_TIMESTAMP);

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
  (1, 1, 1, 1, 1, 'Giovanni Bertotti', 'Giovanni', 'Bertotti', '1865-03-14', '1941-07-19', '1888-11-27', '1891-05-10', 'M', 'Patriarca do ramo Bertotti que imigrou do Veneto para a Serra Gaucha.'),
  (2, 1, 2, 1, 2, 'Tereza Zanetti', 'Tereza', 'Zanetti', '1868-08-02', '1950-01-11', '1888-11-27', '1891-05-10', 'F', 'Esposa de Giovanni; sobrenome aparece como Zanneti em um registro antigo.'),
  (3, 1, 4, 4, 1, 'Antonio Bertotti', 'Antonio', 'Bertotti', '1892-02-20', '1964-10-12', '1916-06-18', NULL, 'M', 'Filho mais velho do casal Giovanni e Tereza.'),
  (4, 1, 4, 5, 1, 'Luigi Bertoti', 'Luigi', 'Bertoti', '1895-09-08', '1972-04-03', '1920-02-14', NULL, 'M', 'Mesmo ramo familiar, com sobrenome registrado sem um T para testar busca aproximada.'),
  (5, 2, 5, 4, 2, 'Maria Sanetti', 'Maria', 'Sanetti', '1897-01-17', '1978-12-01', '1916-06-18', NULL, 'F', 'Esposa de Antonio; o sobrenome varia entre Zanetti e Sanetti em registros.'),
  (6, 1, 4, 3, 1, 'Pietro Bertotti', 'Pietro', 'Bertotti', '1918-04-09', '1991-03-22', '1944-05-06', NULL, 'M', 'Filho de Antonio e Maria, agricultor em Bento Goncalves.'),
  (7, 1, 4, NULL, 3, 'Helena Bertotti', 'Helena', 'Bertotti', '1922-11-25', '2004-08-15', NULL, NULL, 'F', 'Filha de Antonio e Maria; manteve proximidade com os registros da familia.'),
  (8, 2, 3, 3, 3, 'Rosa Bianchi', 'Rosa', 'Bianchi', '1921-07-13', '2002-06-28', '1944-05-06', NULL, 'F', 'Esposa de Pietro.'),
  (9, 1, 3, 6, 1, 'Carlo Bertotti', 'Carlo', 'Bertotti', '1945-12-18', NULL, '1968-09-21', NULL, 'M', 'Filho de Pietro e Rosa; mudou-se para Porto Alegre.'),
  (10, 1, 3, NULL, 1, 'Lucia Bertotti', 'Lucia', 'Bertotti', '1948-05-30', NULL, NULL, NULL, 'F', 'Filha de Pietro e Rosa; aparece como madrinha em registros de batismo.'),
  (11, 2, 6, 6, 2, 'Ana Costa', 'Ana', 'Costa', '1949-10-02', NULL, '1968-09-21', NULL, 'F', 'Esposa de Carlo; organizou documentos da familia no acervo.'),
  (12, 1, 6, 6, 2, 'Marcos Bertotti', 'Marcos', 'Bertotti', '1970-03-03', NULL, '1995-04-22', NULL, 'M', 'Filho de Carlo e Ana; ponto de partida ideal para testar consulta com pais, avos e filhos.'),
  (13, 1, 6, NULL, 2, 'Teresa Bertotti', 'Teresa', 'Bertotti', '1974-09-11', NULL, NULL, NULL, 'F', 'Filha de Carlo e Ana; nome parecido com Tereza para testar sugestoes.'),
  (14, 2, 6, 6, 3, 'Sofia Conti', 'Sofia', 'Conti', '1972-12-08', NULL, '1995-04-22', NULL, 'F', 'Esposa de Marcos.'),
  (15, 2, 6, NULL, 3, 'Enzo Bertotti', 'Enzo', 'Bertotti', '1998-01-19', NULL, NULL, NULL, 'M', 'Filho de Marcos e Sofia; representa a geracao mais nova do ramo principal.'),
  (16, 2, 4, NULL, 2, 'Mateo Sorzeto', 'Mateo', 'Sorzeto', '1988-06-14', NULL, NULL, NULL, 'M', 'Pessoa sem relacao direta com a familia principal, criada para testar busca fuzzy por nome e sobrenome.'),
  (17, 2, 4, NULL, 2, 'Matteo Zorzetto', 'Matteo', 'Zorzetto', '1987-06-14', NULL, NULL, NULL, 'M', 'Variante grafica intencionalmente parecida com Mateo Sorzeto.'),
  (18, 2, 5, NULL, 3, 'Terezza Zaneti', 'Terezza', 'Zaneti', '1966-02-27', NULL, NULL, NULL, 'F', 'Registro adicional com dupla variacao ortografica para exercitar a pesquisa aproximada.');

INSERT INTO public."Relationships" (id, "personId", "relatedPersonId", "relationType")
VALUES
  ('10000000-0000-0000-0000-000000000001', 1, 2, 'SPOUSE'),
  ('10000000-0000-0000-0000-000000000002', 2, 1, 'SPOUSE'),
  ('10000000-0000-0000-0000-000000000003', 3, 5, 'SPOUSE'),
  ('10000000-0000-0000-0000-000000000004', 5, 3, 'SPOUSE'),
  ('10000000-0000-0000-0000-000000000005', 6, 8, 'SPOUSE'),
  ('10000000-0000-0000-0000-000000000006', 8, 6, 'SPOUSE'),
  ('10000000-0000-0000-0000-000000000007', 9, 11, 'SPOUSE'),
  ('10000000-0000-0000-0000-000000000008', 11, 9, 'SPOUSE'),
  ('10000000-0000-0000-0000-000000000009', 12, 14, 'SPOUSE'),
  ('10000000-0000-0000-0000-000000000010', 14, 12, 'SPOUSE'),
  ('10000000-0000-0000-0000-000000000011', 1, 3, 'PARENT'),
  ('10000000-0000-0000-0000-000000000012', 3, 1, 'CHILD'),
  ('10000000-0000-0000-0000-000000000013', 2, 3, 'PARENT'),
  ('10000000-0000-0000-0000-000000000014', 3, 2, 'CHILD'),
  ('10000000-0000-0000-0000-000000000015', 1, 4, 'PARENT'),
  ('10000000-0000-0000-0000-000000000016', 4, 1, 'CHILD'),
  ('10000000-0000-0000-0000-000000000017', 2, 4, 'PARENT'),
  ('10000000-0000-0000-0000-000000000018', 4, 2, 'CHILD'),
  ('10000000-0000-0000-0000-000000000019', 3, 6, 'PARENT'),
  ('10000000-0000-0000-0000-000000000020', 6, 3, 'CHILD'),
  ('10000000-0000-0000-0000-000000000021', 5, 6, 'PARENT'),
  ('10000000-0000-0000-0000-000000000022', 6, 5, 'CHILD'),
  ('10000000-0000-0000-0000-000000000023', 3, 7, 'PARENT'),
  ('10000000-0000-0000-0000-000000000024', 7, 3, 'CHILD'),
  ('10000000-0000-0000-0000-000000000025', 5, 7, 'PARENT'),
  ('10000000-0000-0000-0000-000000000026', 7, 5, 'CHILD'),
  ('10000000-0000-0000-0000-000000000027', 6, 9, 'PARENT'),
  ('10000000-0000-0000-0000-000000000028', 9, 6, 'CHILD'),
  ('10000000-0000-0000-0000-000000000029', 8, 9, 'PARENT'),
  ('10000000-0000-0000-0000-000000000030', 9, 8, 'CHILD'),
  ('10000000-0000-0000-0000-000000000031', 6, 10, 'PARENT'),
  ('10000000-0000-0000-0000-000000000032', 10, 6, 'CHILD'),
  ('10000000-0000-0000-0000-000000000033', 8, 10, 'PARENT'),
  ('10000000-0000-0000-0000-000000000034', 10, 8, 'CHILD'),
  ('10000000-0000-0000-0000-000000000035', 9, 12, 'PARENT'),
  ('10000000-0000-0000-0000-000000000036', 12, 9, 'CHILD'),
  ('10000000-0000-0000-0000-000000000037', 11, 12, 'PARENT'),
  ('10000000-0000-0000-0000-000000000038', 12, 11, 'CHILD'),
  ('10000000-0000-0000-0000-000000000039', 9, 13, 'PARENT'),
  ('10000000-0000-0000-0000-000000000040', 13, 9, 'CHILD'),
  ('10000000-0000-0000-0000-000000000041', 11, 13, 'PARENT'),
  ('10000000-0000-0000-0000-000000000042', 13, 11, 'CHILD'),
  ('10000000-0000-0000-0000-000000000043', 12, 15, 'PARENT'),
  ('10000000-0000-0000-0000-000000000044', 15, 12, 'CHILD'),
  ('10000000-0000-0000-0000-000000000045', 14, 15, 'PARENT'),
  ('10000000-0000-0000-0000-000000000046', 15, 14, 'CHILD'),
  ('10000000-0000-0000-0000-000000000047', 3, 4, 'SIBLING'),
  ('10000000-0000-0000-0000-000000000048', 4, 3, 'SIBLING'),
  ('10000000-0000-0000-0000-000000000049', 6, 7, 'SIBLING'),
  ('10000000-0000-0000-0000-000000000050', 7, 6, 'SIBLING'),
  ('10000000-0000-0000-0000-000000000051', 9, 10, 'SIBLING'),
  ('10000000-0000-0000-0000-000000000052', 10, 9, 'SIBLING'),
  ('10000000-0000-0000-0000-000000000053', 12, 13, 'SIBLING'),
  ('10000000-0000-0000-0000-000000000054', 13, 12, 'SIBLING');

SELECT setval(pg_get_serial_sequence('public.usuarios', 'id'), COALESCE((SELECT MAX(id) FROM public.usuarios), 1), true);
SELECT setval(pg_get_serial_sequence('public.cidades', 'id'), COALESCE((SELECT MAX(id) FROM public.cidades), 1), true);
SELECT setval(pg_get_serial_sequence('public.livros', 'id'), COALESCE((SELECT MAX(id) FROM public.livros), 1), true);
SELECT setval(pg_get_serial_sequence('public.pessoas', 'id'), COALESCE((SELECT MAX(id) FROM public.pessoas), 1), true);

COMMIT;
