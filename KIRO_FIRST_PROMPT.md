# Paste into Kiro chat (Spec mode) after opening the project folder

Read the steering files in .kiro/steering and the spec in .kiro/specs/seance (requirements.md, design.md, tasks.md). They are the source of truth. Start with task 1 and work through the tasks in order. After each task, run the tests, mark the task done in tasks.md and tell me what to check by hand. Stop after task 1 so I can confirm the GitHub Pages link opens on my phone. Before using ggwave and WebLLM, read their current documentation and confirm the APIs, the ggwave payload limit and the smallest available WebLLM model, and update design.md if something differs.

# Agent hook to create in Kiro (Agent Hooks panel → +)
Name: Test on save
Trigger: when a file in src/core/** or tests/** is saved
Instructions: Run `npx vitest run` and, if any test fails, explain the failure in one paragraph and propose a fix. Do not change tests to make them pass unless the test itself is wrong.
