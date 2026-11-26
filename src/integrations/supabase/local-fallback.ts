import type { Database } from "./types";

type TableName = keyof Database["public"]["Tables"];
type RowRecord = Record<string, unknown>;

const SESSION_KEY = "mystudyspace_local_session_v1";
const DB_KEY = "mystudyspace_local_db_v1";
const SEEDED_KEY = "mystudyspace_local_seeded_v1";

const memoryFileStore = new Map<string, { blob: Blob; fileName: string; mimeType: string }>();

export type LocalUser = {
  id: string;
  email: string;
};

export type LocalSession = {
  access_token: string;
  user: LocalUser;
};

type AuthListener = (event: string, session: LocalSession | null) => void;
const authListeners = new Set<AuthListener>();

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readSession(): LocalSession | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as LocalSession) : null;
  } catch {
    return null;
  }
}

function writeSession(session: LocalSession | null) {
  if (!isBrowser()) return;
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage quota errors
  }
}

function notifyAuth(event: string, session: LocalSession | null) {
  for (const listener of authListeners) {
    try {
      listener(event, session);
    } catch {
      // ignore listener errors
    }
  }
}

function uuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function defaultSeedData(userId: string): Record<TableName, RowRecord[]> {
  const now = Date.now();
  const ago = (hours: number) => new Date(now - hours * 3600 * 1000).toISOString();

  const sampleDoc1Path = `${userId}/sample-os-notes.txt`;
  const sampleDoc2Path = `${userId}/sample-dbms-cheatsheet.md`;

  const doc1Text =
    "Operating Systems — CPU Scheduling Quick Notes\n\n" +
    "1. FCFS (First-Come, First-Served): Non-preemptive, simple queue, suffers from convoy effect.\n" +
    "2. SJF (Shortest Job First): Optimal average waiting time; SRTF is its preemptive variant.\n" +
    "3. Round Robin: Time quantum q balances responsiveness and context-switch overhead.\n" +
    "4. Multi-Level Feedback Queue: Adapts priority dynamically based on CPU burst behavior.\n";

  const doc2Text =
    "# DBMS Normalization Quick Reference\n\n" +
    "- 1NF: Atomic column values, no repeating groups.\n" +
    "- 2NF: In 1NF + no partial dependency on a composite primary key.\n" +
    "- 3NF: In 2NF + no transitive dependency (non-key -> non-key).\n" +
    "- BCNF: Every determinant is a candidate key.\n";

  memoryFileStore.set(`study-documents:${sampleDoc1Path}`, {
    blob: new Blob([doc1Text], { type: "text/plain" }),
    fileName: "OS_CPU_Scheduling_Notes.txt",
    mimeType: "text/plain",
  });
  memoryFileStore.set(`study-documents:${sampleDoc2Path}`, {
    blob: new Blob([doc2Text], { type: "text/markdown" }),
    fileName: "DBMS_Normalization_CheatSheet.md",
    mimeType: "text/markdown",
  });

  const doc1Id = uuid();
  const doc2Id = uuid();
  const prog1Id = uuid();
  const prog2Id = uuid();
  const prog3Id = uuid();
  const apt1Id = uuid();
  const apt2Id = uuid();
  const vid1Id = uuid();
  const vid2Id = uuid();

  return {
    documents: [
      {
        id: doc1Id,
        user_id: userId,
        title: "OS — CPU Scheduling Notes",
        description: "FCFS, SJF, Round Robin, and MLFQ comparisons for semester exam revision.",
        category: "Notes",
        file_path: sampleDoc1Path,
        file_name: "OS_CPU_Scheduling_Notes.txt",
        file_size: doc1Text.length,
        mime_type: "text/plain",
        status: "completed",
        created_at: ago(48),
        updated_at: ago(12),
      },
      {
        id: doc2Id,
        user_id: userId,
        title: "DBMS Normalization Cheat Sheet",
        description: "1NF through BCNF rules with quick functional dependency checks.",
        category: "Cheat Sheets",
        file_path: sampleDoc2Path,
        file_name: "DBMS_Normalization_CheatSheet.md",
        file_size: doc2Text.length,
        mime_type: "text/markdown",
        status: "in_progress",
        created_at: ago(20),
        updated_at: ago(6),
      },
    ],
    programming_questions: [
      {
        id: prog1Id,
        user_id: userId,
        title: "Two Sum Using Hash Map",
        language: "DSA",
        topic: "Arrays",
        difficulty: "Easy",
        question:
          "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
        answer:
          "Store each visited number's index in a hash map and check if (target - num) already exists in O(1) average lookup.",
        explanation:
          "Single pass O(n) time and O(n) space avoids the O(n^2) nested loop brute force.",
        notes: "Watch out for duplicate values; check the map before inserting the current index.",
        code: `function twoSum(nums: number[], target: number): [number, number] {\n  const seen = new Map<number, number>();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i]!;\n    if (seen.has(need)) return [seen.get(need)!, i];\n    seen.set(nums[i]!, i);\n  }\n  return [-1, -1];\n}`,
        status: "completed",
        created_at: ago(72),
        updated_at: ago(24),
      },
      {
        id: prog2Id,
        user_id: userId,
        title: "Reverse a Linked List Iteratively",
        language: "C++",
        topic: "Linked Lists",
        difficulty: "Medium",
        question: "Reverse a singly linked list in-place and return the new head pointer.",
        answer:
          "Maintain three pointers: prev, curr, and next. Rewire curr->next = prev as you walk forward.",
        explanation: "Runs in O(n) time with O(1) auxiliary space.",
        notes: "Revise recursive version as well before mock interview.",
        code: `ListNode* reverseList(ListNode* head) {\n  ListNode* prev = nullptr;\n  ListNode* curr = head;\n  while (curr != nullptr) {\n    ListNode* nxt = curr->next;\n    curr->next = prev;\n    prev = curr;\n    curr = nxt;\n  }\n  return prev;\n}`,
        status: "review_again",
        created_at: ago(30),
        updated_at: ago(5),
      },
      {
        id: prog3Id,
        user_id: userId,
        title: "Python Generators & yield Keyword",
        language: "Python",
        topic: "Functions",
        difficulty: "Easy",
        question: "Explain how generators save memory compared to returning a full list.",
        answer:
          "A generator yields one item lazily on each next() call instead of allocating the entire sequence in memory.",
        explanation: "Great for streaming large files or infinite sequences.",
        notes: "Use generator expressions (x*x for x in range(n)) for quick pipelines.",
        code: `def fibonacci(limit: int):\n    a, b = 0, 1\n    for _ in range(limit):\n        yield a\n        a, b = b, a + b`,
        status: "in_progress",
        created_at: ago(14),
        updated_at: ago(3),
      },
    ],
    aptitude_questions: [
      {
        id: apt1Id,
        user_id: userId,
        title: "Pipes & Cisterns — Combined Filling Time",
        category: "Aptitude",
        topic: "Time & Work",
        difficulty: "Medium",
        question:
          "Pipe A fills a tank in 12 hours and Pipe B fills it in 15 hours. How long will both take together?",
        answer: "6 hours 40 minutes (20/3 hours).",
        explanation:
          "Combined rate = 1/12 + 1/15 = 9/60 = 3/20 tank per hour. Total time = 20/3 hours.",
        notes: "Take LCM(12, 15) = 60 units of work to compute mentally in 10 seconds.",
        status: "completed",
        created_at: ago(36),
        updated_at: ago(18),
      },
      {
        id: apt2Id,
        user_id: userId,
        title: "Describe a Tough Bug You Solved",
        category: "HR Interview",
        topic: "Behavioral",
        difficulty: "Easy",
        question: "Use the STAR framework to walk through a real debugging challenge.",
        answer:
          "Situation -> Task -> Action (root-cause isolation with logs/tests) -> Result (measurable fix and prevention).",
        explanation:
          "Keep the technical summary concise and highlight how you verified the fix and prevented regressions.",
        notes: "Prepare 2 concrete project stories under 90 seconds each.",
        status: "in_progress",
        created_at: ago(10),
        updated_at: ago(2),
      },
    ],
    tutorials: [
      {
        id: vid1Id,
        user_id: userId,
        title: "Dynamic Programming Patterns Explained",
        description: "Core memoization and tabulation templates for knapsack, LIS, and grid DP.",
        category: "DSA",
        source_type: "youtube",
        url: "https://www.youtube.com/watch?v=oBt53YbR9Kk",
        file_path: null,
        file_name: null,
        file_size: null,
        mime_type: null,
        allow_download: false,
        status: "in_progress",
        created_at: ago(40),
        updated_at: ago(8),
      },
      {
        id: vid2Id,
        user_id: userId,
        title: "Git & GitHub Visual Workflow Guide",
        description: "Branching, rebasing, and clean pull requests for student team projects.",
        category: "Programming",
        source_type: "youtube",
        url: "https://www.youtube.com/watch?v=RGOj5yH7evk",
        file_path: null,
        file_name: null,
        file_size: null,
        mime_type: null,
        allow_download: false,
        status: "not_started",
        created_at: ago(8),
        updated_at: ago(8),
      },
    ],
    activity_log: [
      {
        id: uuid(),
        user_id: userId,
        section: "aptitude",
        item_id: apt2Id,
        item_title: "Describe a Tough Bug You Solved",
        action: "updated",
        detail: "in_progress",
        created_at: ago(2),
      },
      {
        id: uuid(),
        user_id: userId,
        section: "programming",
        item_id: prog2Id,
        item_title: "Reverse a Linked List Iteratively",
        action: "status",
        detail: "review_again",
        created_at: ago(5),
      },
      {
        id: uuid(),
        user_id: userId,
        section: "documents",
        item_id: doc1Id,
        item_title: "OS — CPU Scheduling Notes",
        action: "status",
        detail: "completed",
        created_at: ago(12),
      },
    ],
  };
}

let inMemoryDb: Record<TableName, RowRecord[]> | null = null;

function ensureSampleBlobs(userId: string) {
  const sample1 = `${userId}/sample-os-notes.txt`;
  const sample2 = `${userId}/sample-dbms-cheatsheet.md`;
  if (!memoryFileStore.has(`study-documents:${sample1}`)) {
    const doc1Text =
      "Operating Systems — CPU Scheduling Quick Notes\n\n" +
      "1. FCFS (First-Come, First-Served): Non-preemptive, simple queue, suffers from convoy effect.\n" +
      "2. SJF (Shortest Job First): Optimal average waiting time; SRTF is its preemptive variant.\n" +
      "3. Round Robin: Time quantum q balances responsiveness and context-switch overhead.\n" +
      "4. Multi-Level Feedback Queue: Adapts priority dynamically based on CPU burst behavior.\n";
    memoryFileStore.set(`study-documents:${sample1}`, {
      blob: new Blob([doc1Text], { type: "text/plain" }),
      fileName: "OS_CPU_Scheduling_Notes.txt",
      mimeType: "text/plain",
    });
  }
  if (!memoryFileStore.has(`study-documents:${sample2}`)) {
    const doc2Text =
      "# DBMS Normalization Quick Reference\n\n" +
      "- 1NF: Atomic column values, no repeating groups.\n" +
      "- 2NF: In 1NF + no partial dependency on a composite primary key.\n" +
      "- 3NF: In 2NF + no transitive dependency (non-key -> non-key).\n" +
      "- BCNF: Every determinant is a candidate key.\n";
    memoryFileStore.set(`study-documents:${sample2}`, {
      blob: new Blob([doc2Text], { type: "text/markdown" }),
      fileName: "DBMS_Normalization_CheatSheet.md",
      mimeType: "text/markdown",
    });
  }
}

function readDb(): Record<TableName, RowRecord[]> {
  const session = readSession();
  const userId = session?.user.id ?? "local-student";

  if (!isBrowser()) {
    if (!inMemoryDb) inMemoryDb = defaultSeedData(userId);
    return inMemoryDb;
  }

  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) {
      ensureSampleBlobs(userId);
      return JSON.parse(raw) as Record<TableName, RowRecord[]>;
    }
    const seeded = defaultSeedData(userId);
    window.localStorage.setItem(DB_KEY, JSON.stringify(seeded));
    window.localStorage.setItem(SEEDED_KEY, "1");
    return seeded;
  } catch {
    if (!inMemoryDb) inMemoryDb = defaultSeedData(userId);
    return inMemoryDb;
  }
}

function writeDb(db: Record<TableName, RowRecord[]>) {
  inMemoryDb = db;
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // ignore storage errors
  }
}

export function storeLocalFile(bucket: string, path: string, file: File) {
  memoryFileStore.set(`${bucket}:${path}`, {
    blob: file,
    fileName: file.name,
    mimeType: file.type || "application/octet-stream",
  });
}

export function getLocalSignedUrl(bucket: string, path: string): string {
  const entry = memoryFileStore.get(`${bucket}:${path}`);
  if (!entry) {
    const fallbackText = `Preview file: ${path.split("/").pop() ?? "document"}\n\nThis file metadata was saved in your local session.`;
    return URL.createObjectURL(new Blob([fallbackText], { type: "text/plain" }));
  }
  return URL.createObjectURL(entry.blob);
}

class LocalQueryBuilder {
  private table: TableName;
  private op: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private payload: RowRecord | RowRecord[] | null = null;
  private filters: Array<{ col: string; val: unknown }> = [];
  private orderBy: { col: string; ascending: boolean } | null = null;
  private maxRows: number | null = null;
  private expectSingle = false;
  private returnData = false;

  constructor(table: TableName) {
    this.table = table;
  }

  select(_columns?: string) {
    if (this.op === "select") this.op = "select";
    this.returnData = true;
    return this;
  }

  insert(rows: RowRecord | RowRecord[]) {
    this.op = "insert";
    this.payload = rows;
    return this;
  }

  update(patch: RowRecord) {
    this.op = "update";
    this.payload = patch;
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  upsert(rows: RowRecord | RowRecord[], _opts?: { onConflict?: string }) {
    this.op = "upsert";
    this.payload = rows;
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push({ col, val });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderBy = { col, ascending: opts?.ascending ?? true };
    return this;
  }

  limit(n: number) {
    this.maxRows = n;
    return this;
  }

  single() {
    this.expectSingle = true;
    this.returnData = true;
    return this;
  }

  private execute(): { data: unknown; error: Error | null } {
    const db = readDb();
    const tableRows = [...(db[this.table] ?? [])];
    const now = new Date().toISOString();
    const userId = readSession()?.user.id ?? "local-student";

    const matches = (row: RowRecord) => this.filters.every((f) => row[f.col] === f.val);

    if (this.op === "select") {
      let result = tableRows.filter(matches);
      if (this.orderBy) {
        const { col, ascending } = this.orderBy;
        result.sort((a, b) => {
          const av = String(a[col] ?? "");
          const bv = String(b[col] ?? "");
          return ascending ? av.localeCompare(bv) : bv.localeCompare(av);
        });
      }
      if (this.maxRows !== null) {
        result = result.slice(0, this.maxRows);
      }
      if (this.expectSingle) {
        return { data: result[0] ?? null, error: result[0] ? null : new Error("Row not found") };
      }
      return { data: result, error: null };
    }

    if (this.op === "insert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload ?? {}];
      const inserted = items.map((item) => ({
        id: uuid(),
        user_id: userId,
        created_at: now,
        updated_at: now,
        ...item,
      }));
      db[this.table] = [...inserted, ...tableRows];
      writeDb(db);
      if (this.expectSingle) return { data: inserted[0], error: null };
      return { data: this.returnData ? inserted : null, error: null };
    }

    if (this.op === "update") {
      const patch = (this.payload as RowRecord) ?? {};
      const updated: RowRecord[] = [];
      db[this.table] = tableRows.map((row) => {
        if (!matches(row)) return row;
        const next = { ...row, ...patch, updated_at: now };
        updated.push(next);
        return next;
      });
      writeDb(db);
      if (this.expectSingle) return { data: updated[0] ?? null, error: null };
      return { data: this.returnData ? updated : null, error: null };
    }

    if (this.op === "delete") {
      db[this.table] = tableRows.filter((row) => !matches(row));
      writeDb(db);
      return { data: null, error: null };
    }

    if (this.op === "upsert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload ?? {}];
      const nextRows = [...tableRows];
      for (const item of items) {
        const id = typeof item["id"] === "string" ? item["id"] : uuid();
        const idx = nextRows.findIndex((r) => r["id"] === id);
        if (idx >= 0) {
          nextRows[idx] = { ...nextRows[idx], ...item, id, user_id: userId, updated_at: now };
        } else {
          nextRows.unshift({
            created_at: now,
            updated_at: now,
            ...item,
            id,
            user_id: userId,
          });
        }
      }
      db[this.table] = nextRows;
      writeDb(db);
      return { data: null, error: null };
    }

    return { data: null, error: null };
  }

  then<TResult1 = { data: unknown; error: Error | null }, TResult2 = never>(
    onfulfilled?:
      ((value: { data: unknown; error: Error | null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

export function createLocalSupabaseClient() {
  return {
    auth: {
      async getSession() {
        return { data: { session: readSession() }, error: null };
      },
      async getUser() {
        const session = readSession();
        if (!session) {
          return { data: { user: null }, error: new Error("Not signed in") };
        }
        return { data: { user: session.user }, error: null };
      },
      async signInWithPassword({ email }: { email: string; password: string }) {
        const session: LocalSession = {
          access_token: `local-token-${Date.now()}`,
          user: { id: "local-student", email: email.trim() },
        };
        writeSession(session);
        notifyAuth("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },
      async signUp({ email }: { email: string; password: string; options?: unknown }) {
        const session: LocalSession = {
          access_token: `local-token-${Date.now()}`,
          user: { id: "local-student", email: email.trim() },
        };
        writeSession(session);
        notifyAuth("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },
      async signOut() {
        writeSession(null);
        notifyAuth("SIGNED_OUT", null);
        return { error: null };
      },
      async resetPasswordForEmail(_email: string, _opts?: unknown) {
        return { data: {}, error: null };
      },
      async updateUser({ password: _password }: { password: string }) {
        const session = readSession();
        if (session) notifyAuth("USER_UPDATED", session);
        return { data: { user: session?.user ?? null }, error: null };
      },
      onAuthStateChange(callback: AuthListener) {
        authListeners.add(callback);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                authListeners.delete(callback);
              },
            },
          },
        };
      },
    },
    from(table: TableName) {
      return new LocalQueryBuilder(table);
    },
    storage: {
      from(bucket: string) {
        return {
          async remove(paths: string[]) {
            for (const p of paths) memoryFileStore.delete(`${bucket}:${p}`);
            return { data: [], error: null };
          },
          async createSignedUrl(path: string, _expiresIn: number, _opts?: { download?: string }) {
            return { data: { signedUrl: getLocalSignedUrl(bucket, path) }, error: null };
          },
        };
      },
    },
  };
}
