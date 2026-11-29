/**
 * CommandStack — Undo/Redo via two stacks (Command pattern + Stack DSA).
 *
 * DSA:
 *   Structure  : Two arrays used as LIFO stacks (push/pop = O(1))
 *   Execute    : O(1) + cost of command.execute()
 *   Undo       : O(1) + cost of command.undo()
 *   Redo       : O(1) + cost of command.execute()
 *   Space      : O(history limit)
 *
 * Why Stack (LIFO): The most recently executed command is the one that must
 * be undone first — LIFO order is exactly what undo/redo requires.
 *
 * Use cases in INTAM:
 *   - CMS page editor: undo/redo content changes
 *   - Admin bulk-edit operations on products/projects
 *   - Career posting status changes with rollback capability
 *
 * Integration note: Commands are serialisable value objects. For multi-user
 * collaborative editing, integrate with an event-sourcing store.
 */
export interface Command<T> {
  readonly description: string;
  execute(): Promise<T> | T;
  undo():    Promise<void> | void;
}

export class CommandStack<T = unknown> {
  private readonly undoStack: Command<T>[] = [];
  private readonly redoStack: Command<T>[] = [];

  constructor(private readonly maxHistory = 50) {}

  async execute(command: Command<T>): Promise<T> {
    const result = await command.execute();
    this.undoStack.push(command);
    if (this.undoStack.length > this.maxHistory) this.undoStack.shift();
    this.redoStack.length = 0;   // new command clears redo history
    return result;
  }

  async undo(): Promise<void> {
    const command = this.undoStack.pop();
    if (!command) return;
    await command.undo();
    this.redoStack.push(command);
  }

  async redo(): Promise<void> {
    const command = this.redoStack.pop();
    if (!command) return;
    const result = await command.execute();
    this.undoStack.push(command);
    return result as any;
  }

  get canUndo(): boolean { return this.undoStack.length > 0; }
  get canRedo(): boolean { return this.redoStack.length > 0; }
  get undoHistory(): string[] { return this.undoStack.map((c) => c.description).reverse(); }
  get redoHistory(): string[] { return this.redoStack.map((c) => c.description).reverse(); }

  clear(): void {
    this.undoStack.length = 0;
    this.redoStack.length = 0;
  }
}
