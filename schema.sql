CREATE TABLE IF NOT EXISTS `portfolio_changes` (
	`id` text PRIMARY KEY NOT NULL,
	`content` text NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `counts` (
	`id` text PRIMARY KEY NOT NULL,
	`n` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `inbox` (
	`id` text PRIMARY KEY NOT NULL,
	`content` text NOT NULL,
	`created` integer NOT NULL,
	`seen` integer DEFAULT 0 NOT NULL
);
CREATE INDEX IF NOT EXISTS inbox_time ON inbox(created);
CREATE TABLE IF NOT EXISTS limits (id TEXT PRIMARY KEY, deadline INTEGER NOT NULL, n INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS adank_sessions (
 digest TEXT PRIMARY KEY NOT NULL,
 owner TEXT NOT NULL,
 project TEXT NOT NULL,
 auth_time INTEGER NOT NULL,
 expires INTEGER NOT NULL
);
