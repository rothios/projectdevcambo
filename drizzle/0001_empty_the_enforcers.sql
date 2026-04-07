CREATE TABLE `members` (
	`id` varchar(64) NOT NULL,
	`email` varchar(320) NOT NULL,
	`accessKey` varchar(64) NOT NULL,
	`expiry` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`role` enum('member','admin') NOT NULL DEFAULT 'member',
	CONSTRAINT `members_id` PRIMARY KEY(`id`),
	CONSTRAINT `members_accessKey_unique` UNIQUE(`accessKey`)
);
--> statement-breakpoint
CREATE TABLE `servers` (
	`id` varchar(64) NOT NULL,
	`name` varchar(255) NOT NULL,
	`link` text NOT NULL,
	`category` varchar(255),
	`icon` text,
	`status` varchar(64) DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `servers_id` PRIMARY KEY(`id`)
);
