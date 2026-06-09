# Agent Instructions

## Overview
This project is a simple browser extension that manipulates the look of a user's feed on various social-media-style sites

## Structure
Simple architecture: The project root contains the extension manifest
* The Samples directory (contents gitignored) contains sample pages and API calls to help build the plugin

## Tech Stack
* Extension: Manifest v3
* Javascript
* No runtime dependencies — plain DOM APIs (jQuery was removed as unnecessary; see SPEC.md TD_NO_JQUERY)

# Next Steps
- See TODO.md

# Coding Practices
Project requirements are defined by the end-user documentation in README.md. To implement these requirements:
* Before any code is written for a new feature or requirement, break down the contents of README.md into software specifications in SPEC.md. Items that were derived from the README should be tagged with an "EUD_" prefix.
* Features will require engineering decisions that should not be spelled out in the end user documentation. Talk through the new feature, and record any implementation decisions in the spec, tagged with an "TD_" prefix (for Technical Decision)
* Write automated tests that verify the full behavior outlined in the spec. Initially, these tests will fail.
  * Automated tests must be tagged with the spec items they cover.
* Implement the feature.
* Once the feature is implemented, all the new tests will pass, and keeping those tests will prevent future regressions.
* At stopping points, always note next steps for implementation (if any) in TODO.md


## Guidelines
* Keep code simple
* Update code comments and documentation when code changes
  * Track architectural decisions in ARCHITECTURE.md, and update that document when something changes
* Prefer human-readability over brevity in the code, both in structure and in naming
* Code should be made reusable wherever possible, rather than duplicated
* Config variables for the extension, if needed, must only be defined in the local config file
* Avoid introducing new dependencies
* Reuse existing structures and patterns when writing new features
* Code should be testable, with common patterns abstracted out to short reusable helper functions
* The human user will handle all git commands; No need to remind them to do it

## Dependencies
* 3rd party dependencies must be kept current
* Avoid introducing new dependencies to production code
* Dependencies must be removed when no longer needed

## Logging
* Always log key events for system visibility
* Always use the appropriate log level
  * Errors should be reserved for system-level problems that represent an unexpected outage or partial loss of functionality, which may require developer attention to address
  * Use Warnings for events that are unexpected, not optimal, and/or poorly handled, but that do not represent a system outage or loss of functionality that a user would notice.
  * Info should be used to enbable things like counting, tracking, or monitoring performance, and general system activity audits
  * Debug should be saved for verbose logs that are usually not wanted unless there is a problem that requires temporary in-depth troubleshooting
* Changing log level must be achieveable via a settings change, rather than a code deploy

## Automated Testing
* Write tests to ensure adherence to the end-user documentation, to uncover bugs in existing code, and to prevent future regressions
* When tests fail, start by looking for bugs in the code covered by the test
* Automated tests must mock everything that may contact external services, including the local database (with an exception for true integration testing, to be done against a test database)
* All potentially destructive code (code that could delete or overwrite existing data) must have test coverage
* All code that could possibly handle a user's Personally Identifiable Information (PII) must have test coverage
* All code initiating calls to external services must have test coverage
* Examine test run output for errors and warnings, and address them appropriately
  * If they are warnings or errors we are intentionally throwing or expecting as part of the test, try to catch them gracefully before they make it to test output
  * If they are errors or warnings thrown by the test infrastructure, or unexpected messages from the code we are testing, diagnose and address the underlying issue being described
* Test the things we expect to happen. Also test things like edge cases, missing resources, garbage inputs, and successful prevention of things we don't want to happen.

## Refactoring
* Code should occasionally be refactored to:
  * Comply with new requirements or objectives
  * Simplify existing code
  * Improve performance
  * Remove or update old dependencies
  * Remove deprecated features and general cruft
* Keep code refactoring work separate from feature development
  * When new features require refactoring, do the required refactor as a separate prep commit before working on the new feature directly
* Refactoring should be targeted, with individual refactoring commits confined to one or two improvements
* When refactoring, first make sure the targeted code has thorough test coverage for all expected behavior in that part of the system. After the refactor, reuse those tests to verify that the refactor does not change any expected system behavior
  * It is not unusual to uncover and fix pre-existing bugs as part of this process. These should be documented in the commit message

### Browser Extension Guidelines
* Extensions should work for as many current browsers as possible: Avoid implementing features that will narrow the pool of supported browsers.
* Add console.log statements throughout result processing to facilitate easy diagnosis of script behavior
* Minimize the potential for 3rd parties to detect the extension
