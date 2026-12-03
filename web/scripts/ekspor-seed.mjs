import { writeFileSync } from "node:fs"
import { actions } from "../src/fixtures/actions.ts"
import { people } from "../src/fixtures/people.ts"
import { projects } from "../src/fixtures/projects.ts"

const tujuan = new URL("../../server/seed/demo.json", import.meta.url)
writeFileSync(tujuan, JSON.stringify({ people, projects, actions }, null, 2) + "\n")
console.log(`${people.length} orang, ${projects.length} proyek, ${actions.length} action -> ${tujuan.pathname}`)
