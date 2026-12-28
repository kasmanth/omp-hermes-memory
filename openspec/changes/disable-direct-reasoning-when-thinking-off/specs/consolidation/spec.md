## ADDED Requirements

### Requirement: Proposal prompt excludes fence wrappers from entry copies
Automatic consolidation proposal prompts SHALL tell the model that replace and remove entry references must copy the entry text only, never the `memory-context` wrapper, its preamble, the `END MEMORY` line, or the Usage Signals section.

#### Scenario: Prompt excludes wrapper text from entry references
- **WHEN** an automatic consolidation proposal prompt is built
- **THEN** the prompt tells the model to copy entries without the `memory-context` wrapper, its preamble, the END MEMORY line, or the Usage Signals section
