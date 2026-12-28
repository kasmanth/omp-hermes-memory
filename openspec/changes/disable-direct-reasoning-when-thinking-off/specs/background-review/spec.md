## ADDED Requirements

### Requirement: Direct completions disable reasoning when thinking is off
When the effective thinking level is `off` for a reasoning-capable model, direct completion requests SHALL ask the provider to disable reasoning instead of leaving the provider's default thinking behavior in place. When thinking is unset or the model does not support reasoning, the request SHALL NOT set the reasoning-disable flag.

#### Scenario: Thinking off disables provider reasoning
- **WHEN** a reasoning-capable model is called with effective thinking `off`
- **THEN** the request options include the provider reasoning-disable flag and omit the reasoning level

#### Scenario: Thinking unset leaves provider default
- **WHEN** a reasoning-capable model is called with no effective thinking override
- **THEN** the request options do not set the reasoning-disable flag

#### Scenario: Non-reasoning model is unchanged
- **WHEN** a model without reasoning support is called with thinking `off`
- **THEN** the request options do not set the reasoning-disable flag
