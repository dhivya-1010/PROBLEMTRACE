import { UserRecord } from "@/types";
import { mutateJsonFile, readJsonFile, writeJsonFile } from "@/lib/utils/jsonStore";

const USERS_FILE = "users.json";

export const userRepository = {
  async findAll(): Promise<UserRecord[]> {
    return readJsonFile<UserRecord>(USERS_FILE);
  },

  async findById(id: string): Promise<UserRecord | undefined> {
    const users = await readJsonFile<UserRecord>(USERS_FILE);
    return users.find((u) => u.id === id);
  },

  async findByCode(userCode: string): Promise<UserRecord | undefined> {
    const users = await readJsonFile<UserRecord>(USERS_FILE);
    return users.find((u) => u.userCode.toLowerCase() === userCode.toLowerCase());
  },

  async findByHandle(handle: string): Promise<UserRecord | undefined> {
    const normalized = handle.startsWith("@") ? handle.toLowerCase() : `@${handle.toLowerCase()}`;
    const users = await readJsonFile<UserRecord>(USERS_FILE);
    return users.find((u) => u.handle.toLowerCase() === normalized);
  },

  async create(record: UserRecord): Promise<UserRecord> {
    return mutateJsonFile<UserRecord, UserRecord>(USERS_FILE, (users) => ({
      nextRecords: [...users, record],
      result: record,
    }));
  },

  async createWithNextCode(
    buildRecord: (nextUserCode: string, existingUsers: UserRecord[]) => UserRecord
  ): Promise<UserRecord> {
    return mutateJsonFile<UserRecord, UserRecord>(USERS_FILE, (users) => {
      let maxNum = 0;
      for (const u of users) {
        const match = /^USR-(\d+)$/i.exec(u.userCode || "");
        if (match) {
          const parsed = parseInt(match[1], 10);
          if (parsed > maxNum) maxNum = parsed;
        }
      }
      const nextCode = `USR-${String(maxNum + 1).padStart(6, "0")}`;
      const record = buildRecord(nextCode, users);
      return {
        nextRecords: [...users, record],
        result: record,
      };
    });
  },

  async update(id: string, updater: (current: UserRecord) => UserRecord): Promise<UserRecord | null> {
    return mutateJsonFile<UserRecord, UserRecord | null>(USERS_FILE, (users) => {
      const idx = users.findIndex((u) => u.id === id);
      if (idx === -1) {
        return { nextRecords: users, result: null };
      }
      const updated = updater(users[idx]);
      const nextRecords = [...users];
      nextRecords[idx] = updated;
      return { nextRecords, result: updated };
    });
  },

  async delete(id: string): Promise<boolean> {
    return mutateJsonFile<UserRecord, boolean>(USERS_FILE, (users) => {
      const nextRecords = users.filter((u) => u.id !== id);
      if (nextRecords.length === users.length) {
        return { nextRecords: users, result: false };
      }
      return { nextRecords, result: true };
    });
  },

  async replaceAll(records: UserRecord[]): Promise<void> {
    await writeJsonFile(USERS_FILE, records);
  },
};
