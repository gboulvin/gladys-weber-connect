# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-10

### Added

- Weber Connect integration: Weber barbecues and probe thermometers read from the Weber cloud (ambient temperature, battery, up to four probes with their target).
- Scene triggers `target_reached` and `device_offline`, scene actions `refresh_devices` and `get_probe_temperature`, and the `grill_status` dashboard widget.
- Configuration: account email and password, API URL (Weber publishes no documented API, so the URL is a setting) and refresh interval; a "Test the connection" button.
- Documentation and manifest texts in English, French, German and Spanish; cover image.

### Changed

- Cloud transport only. SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1).

### Removed

- The template demo code (weather station, plug, light, camera, motion sensor and their manifest entries, tests and docs).

[Unreleased]: https://github.com/gboulvin/gladys-weber-connect/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-weber-connect/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-weber-connect/releases/tag/v1.1.0
