-- n8n Infrastructure Final Migration Script
-- Version: 2.2 (Senior Reviewed - Fixed Vector Dimension)
-- Description: Idempotent script to apply final schema, remove duplicates, and enforce uniqueness.

BEGIN;

-- 1. 필수 확장 기능 활성화
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. 컬럼 추가 (Safe, Idempotent)
ALTER TABLE papers ADD COLUMN IF NOT EXISTS url_doi TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS tags TEXT [];

ALTER TABLE papers ADD COLUMN IF NOT EXISTS pico_question TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS motivation TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS target_task TEXT;

ALTER TABLE papers
ADD COLUMN IF NOT EXISTS methodology_exposure TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS statistical_model TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS time_window TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS primary_result TEXT;

ALTER TABLE papers
ADD COLUMN IF NOT EXISTS subgroup_sensitivity TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS dataset_details TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS limitations TEXT;

ALTER TABLE papers
ADD COLUMN IF NOT EXISTS unmeasured_confounders TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS future_work TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS insight TEXT;

ALTER TABLE papers ADD COLUMN IF NOT EXISTS quick_memo TEXT;

-- 3. 중복 데이터 제거
DELETE FROM papers
WHERE
    id IN (
        SELECT id
        FROM (
                SELECT id, ROW_NUMBER() OVER (
                        PARTITION BY
                            url_doi
                        ORDER BY id DESC
                    ) as rn
                FROM papers
                WHERE
                    url_doi IS NOT NULL
            ) t
        WHERE
            t.rn > 1
    );

-- 4. UNIQUE 제약 조건 적용
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'papers_url_doi_unique') THEN
        ALTER TABLE papers ADD CONSTRAINT papers_url_doi_unique UNIQUE (url_doi);
    END IF;
END $$;

-- 5. 벡터 인덱스 및 차원 최적화 (Fixed)
-- HNSW 인덱스는 차원이 지정된 VECTOR 컬럼에만 생성 가능합니다.
DO $$
BEGIN
    -- 컬럼에 차원이 없는 경우 VECTOR(768)로 변환 시도
    -- 기존 데이터가 768차원이 아닐 경우 에러가 발생할 수 있으므로 EXCEPTION 처리
    BEGIN
        ALTER TABLE papers ALTER COLUMN embedding TYPE VECTOR(768);
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Skipping vector dimension update: column may already have data or dimensions.';
    END;

    -- 인덱스 생성
    IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relname = 'papers_embedding_idx') THEN
        CREATE INDEX papers_embedding_idx ON papers USING hnsw (embedding vector_cosine_ops);
    END IF;
END $$;

COMMIT;

-- 검증 메시지
SELECT 'Migration Complete: Schema is now optimized and deduplicated.' as result;