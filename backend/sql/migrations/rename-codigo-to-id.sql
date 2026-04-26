BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'usuarios' AND column_name = 'codigo_usuario'
  ) THEN
    ALTER TABLE public.usuarios RENAME COLUMN codigo_usuario TO id;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'cidades' AND column_name = 'codigo_cidade'
  ) THEN
    ALTER TABLE public.cidades RENAME COLUMN codigo_cidade TO id;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'livros' AND column_name = 'codigo_livro'
  ) THEN
    ALTER TABLE public.livros RENAME COLUMN codigo_livro TO id;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'livros' AND column_name = 'codigo_usuario'
  ) THEN
    ALTER TABLE public.livros RENAME COLUMN codigo_usuario TO usuario_id;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'pessoas' AND column_name = 'codigo_usuario'
  ) THEN
    ALTER TABLE public.pessoas RENAME COLUMN codigo_usuario TO usuario_id;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'pessoas' AND column_name = 'codigo_cidade_nascimento'
  ) THEN
    ALTER TABLE public.pessoas RENAME COLUMN codigo_cidade_nascimento TO cidade_nascimento_id;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'pessoas' AND column_name = 'codigo_cidade_casamento'
  ) THEN
    ALTER TABLE public.pessoas RENAME COLUMN codigo_cidade_casamento TO cidade_casamento_id;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'pessoas' AND column_name = 'codigo_livro'
  ) THEN
    ALTER TABLE public.pessoas RENAME COLUMN codigo_livro TO livro_id;
  END IF;
END $$;

ALTER SEQUENCE IF EXISTS public.usuarios_codigo_usuario_seq RENAME TO usuarios_id_seq;
ALTER SEQUENCE IF EXISTS public.cidades_codigo_cidade_seq RENAME TO cidades_id_seq;
ALTER SEQUENCE IF EXISTS public.livros_codigo_livro_seq RENAME TO livros_id_seq;
ALTER SEQUENCE IF EXISTS public.pessoas_codigo_pessoa_seq RENAME TO pessoas_id_seq;

COMMIT;
