CREATE TABLE `admin_actions` (
	`action_id` int AUTO_INCREMENT NOT NULL,
	`complaint_id` int NOT NULL,
	`action_description` text,
	`action_time` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `admin_actions_action_id` PRIMARY KEY(`action_id`)
);
--> statement-breakpoint
CREATE TABLE `departments` (
	`dept_id` int AUTO_INCREMENT NOT NULL,
	`dept_name` varchar(128) NOT NULL,
	`contact_email` varchar(320),
	CONSTRAINT `departments_dept_id` PRIMARY KEY(`dept_id`)
);
--> statement-breakpoint
CREATE TABLE `locations` (
	`area_id` int AUTO_INCREMENT NOT NULL,
	`area_name` varchar(255) NOT NULL,
	`city` varchar(128),
	`state` varchar(128),
	CONSTRAINT `locations_area_id` PRIMARY KEY(`area_id`)
);
--> statement-breakpoint
CREATE TABLE `recommendations` (
	`rec_id` int AUTO_INCREMENT NOT NULL,
	`complaint_id` int NOT NULL,
	`dept_id` int NOT NULL,
	`suggested_action` text,
	`priority_reason` varchar(255),
	`generated_time_rec` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `recommendations_rec_id` PRIMARY KEY(`rec_id`)
);
--> statement-breakpoint
CREATE TABLE `status_logs` (
	`log_id` int AUTO_INCREMENT NOT NULL,
	`complaint_id` int NOT NULL,
	`previous_status` varchar(64),
	`updated_by` varchar(128),
	`update_time` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `status_logs_log_id` PRIMARY KEY(`log_id`)
);
