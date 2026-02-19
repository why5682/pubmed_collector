CREATE TABLE IF NOT EXISTS papers (
    id SERIAL PRIMARY KEY,
    uid TEXT,
    title TEXT,
    url TEXT,
    url_doi TEXT UNIQUE,
    content TEXT,
    authors TEXT,
    journal TEXT,
    study_design TEXT,
    methodology JSONB,
    key_findings JSONB,
    limitations TEXT,
    relevance_score INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for duplicate components
CREATE INDEX IF NOT EXISTS idx_papers_url_doi ON papers (url_doi);