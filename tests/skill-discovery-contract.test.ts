/**
 * Contract test for OMP's skill index.
 *
 * OMP discovers skills by the frontmatter `description` alone — the SKILL.md
 * body never reaches the skill index. This test pins that contract with OMP's
 * own loader, so a change in indexing fails here instead of silently degrading
 * discovery.
 */

import { describe, it } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { loadSkillsFromDir } from "@oh-my-pi/pi-coding-agent/extensibility/skills";

async function writeSkill(dir: string, slug: string, description: string, whenToUse: string): Promise<void> {
  const skillDir = path.join(dir, slug);
  await fs.mkdir(skillDir, { recursive: true });
  await fs.writeFile(
    path.join(skillDir, "SKILL.md"),
    `---\nname: ${slug}\ndescription: "${description}"\n---\n## When to Use\n${whenToUse}\n`,
    "utf-8",
  );
}

describe("OMP skill index contract", () => {
  it("surfaces description triggers in the index and never body-only triggers", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "pi-skill-discovery-contract-"));
    try {
      const skillsDir = path.join(root, "skills");
      await writeSkill(
        skillsDir,
        "branch-check-description",
        "Check git branch state. Use when asked to check branches or which branches are unmerged.",
        "Use when the user asks to compare local and remote branch state.",
      );
      await writeSkill(
        skillsDir,
        "branch-check-body-only",
        "Check git branch state: local vs remote counts, unmerged branches.",
        "Triggered when asked to check branches. Keywords: branch check, unmerged.",
      );

      const result = await loadSkillsFromDir({ dir: skillsDir, source: "custom:user" });
      const byName = new Map(result.skills.map((skill) => [skill.name, skill.description]));

      assert.ok(byName.has("branch-check-description"), "both skills are indexed by name");
      assert.ok(byName.has("branch-check-body-only"), "both skills are indexed by name");
      assert.match(byName.get("branch-check-description") ?? "", /Use when asked to check branches/);
      assert.doesNotMatch(byName.get("branch-check-body-only") ?? "", /Keywords: branch check, unmerged/);
    } finally {
      try {
        await fs.rm(root, { recursive: true, force: true });
      } catch {
        // Windows may keep the directory busy briefly; the temp dir is disposable.
      }
    }
  });
});
