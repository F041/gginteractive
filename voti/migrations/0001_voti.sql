CREATE TABLE voti (
  gioco  TEXT NOT NULL,
  chi    TEXT NOT NULL,
  lingua TEXT NOT NULL,
  giorno TEXT NOT NULL DEFAULT (date('now')),
  PRIMARY KEY (gioco, chi)
) WITHOUT ROWID;
