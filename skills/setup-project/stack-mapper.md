# Stack → Skills + Hooks Mapping

## Always Install (every project)

| Skill | Marketplace | Reason |
|-------|-------------|--------|
| superpowers | claude-plugins-official | Core workflow: brainstorm→plan→TDD→review→finish |
| security-review | everything-claude-code | Security checklist before every commit |
| verification-loop | everything-claude-code | 6-phase verification before claiming done |

## Stack Detection Files

| File | Detected Stack |
|------|---------------|
| package.json + tsconfig.json | TypeScript |
| package.json (no tsconfig) | JavaScript |
| next.config.js / next.config.ts | Next.js |
| vite.config.ts | Vite |
| tailwind.config.js | Tailwind CSS |
| src/components/ or src/pages/ | React (confirm with package.json) |
| requirements.txt / pyproject.toml | Python |
| manage.py | Django |
| Cargo.toml | Rust |
| go.mod | Go |
| pom.xml | Java/Maven |
| build.gradle | Java/Gradle |
| pubspec.yaml | Flutter/Dart |
| Package.swift | Swift |
| docker-compose.yml | Docker |
| prisma/schema.prisma | Prisma/Database |

## Per-Stack Skills

### React / TypeScript
| Skill | Marketplace | Stars |
|-------|-------------|-------|
| frontend-patterns | everything-claude-code | 141k |
| e2e-testing | everything-claude-code | 141k |
| tdd-workflow | everything-claude-code | 141k |

### React + Heavy UI/UX
| Skill | Marketplace | Stars |
|-------|-------------|-------|
| ui-ux-pro-max | nextlevelbuilder/ui-ux-pro-max-skill | 59.6k |

Add when: project has design system, Figma references, component library, or user mentions UI/UX focus.

### Next.js (add to React set)
| Skill | Marketplace | Stars |
|-------|-------------|-------|
| nextjs-turbopack | everything-claude-code | 141k |

### Python / Django
| Skill | Marketplace | Stars |
|-------|-------------|-------|
| python-patterns | everything-claude-code | 141k |
| django-patterns | everything-claude-code | 141k |
| django-tdd | everything-claude-code | 141k |
| django-security | everything-claude-code | 141k |
| postgres-patterns | everything-claude-code | 141k |

### Rust
| Skill | Marketplace | Stars |
|-------|-------------|-------|
| rust-patterns | everything-claude-code | 141k |
| rust-testing | everything-claude-code | 141k |
| rust-build | everything-claude-code | 141k |

### Go
| Skill | Marketplace | Stars |
|-------|-------------|-------|
| golang-patterns | everything-claude-code | 141k |
| golang-testing | everything-claude-code | 141k |
| go-build | everything-claude-code | 141k |

### Java / Spring Boot
| Skill | Marketplace | Stars |
|-------|-------------|-------|
| springboot-patterns | everything-claude-code | 141k |
| jpa-patterns | everything-claude-code | 141k |
| springboot-security | everything-claude-code | 141k |
| springboot-tdd | everything-claude-code | 141k |

### Security / Audit Work
| Skill | Marketplace | Stars |
|-------|-------------|-------|
| code-auditing | trailofbits | 5k |
| verification | trailofbits | 5k |

Add when: project has "security", "audit", "pentest", "compliance" in name or CLAUDE.md.

### Docker / DevOps
| Skill | Marketplace | Stars |
|-------|-------------|-------|
| docker-patterns | everything-claude-code | 141k |
| deployment-patterns | everything-claude-code | 141k |

## Hook Templates

### TypeScript / React
```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "npx prettier --write \"$CLAUDE_TOOL_INPUT_FILE_PATH\" 2>/dev/null || true"
          }
        ]
      }
    ]
  }
}
```

### Python
```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "python -m black \"$CLAUDE_TOOL_INPUT_FILE_PATH\" 2>/dev/null || true"
          }
        ]
      }
    ]
  }
}
```

### Rust
```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "rustfmt \"$CLAUDE_TOOL_INPUT_FILE_PATH\" 2>/dev/null || true"
          }
        ]
      }
    ]
  }
}
```

### Go
```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "gofmt -w \"$CLAUDE_TOOL_INPUT_FILE_PATH\" 2>/dev/null || true"
          }
        ]
      }
    ]
  }
}
```
