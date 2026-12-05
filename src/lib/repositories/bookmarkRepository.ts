import { BookmarkRecord } from "@/types";
import { mutateJsonFile, readJsonFile, writeJsonFile } from "@/lib/utils/jsonStore";

const BOOKMARKS_FILE = "bookmarks.json";

export const bookmarkRepository = {
  async findAll(): Promise<BookmarkRecord[]> {
    return readJsonFile<BookmarkRecord>(BOOKMARKS_FILE);
  },

  async findByUserId(userId: string): Promise<BookmarkRecord[]> {
    const bookmarks = await readJsonFile<BookmarkRecord>(BOOKMARKS_FILE);
    return bookmarks.filter((b) => b.userId === userId);
  },

  async findByPostAndUser(postId: string, userId: string): Promise<BookmarkRecord | undefined> {
    const bookmarks = await readJsonFile<BookmarkRecord>(BOOKMARKS_FILE);
    return bookmarks.find((b) => b.postId === postId && b.userId === userId);
  },

  async createIfNotExists(record: BookmarkRecord): Promise<{ created: boolean; record: BookmarkRecord }> {
    return mutateJsonFile<BookmarkRecord, { created: boolean; record: BookmarkRecord }>(BOOKMARKS_FILE, (bookmarks) => {
      const existing = bookmarks.find(
        (b) => b.postId === record.postId && b.userId === record.userId
      );
      if (existing) {
        return { nextRecords: bookmarks, result: { created: false, record: existing } };
      }
      return { nextRecords: [...bookmarks, record], result: { created: true, record } };
    });
  },

  async deleteByPostAndUser(postId: string, userId: string): Promise<boolean> {
    return mutateJsonFile<BookmarkRecord, boolean>(BOOKMARKS_FILE, (bookmarks) => {
      const nextRecords = bookmarks.filter(
        (b) => !(b.postId === postId && b.userId === userId)
      );
      if (nextRecords.length === bookmarks.length) {
        return { nextRecords: bookmarks, result: false };
      }
      return { nextRecords, result: true };
    });
  },

  async deleteByPostId(postId: string): Promise<number> {
    return mutateJsonFile<BookmarkRecord, number>(BOOKMARKS_FILE, (bookmarks) => {
      const nextRecords = bookmarks.filter((b) => b.postId !== postId);
      return {
        nextRecords,
        result: bookmarks.length - nextRecords.length,
      };
    });
  },

  async replaceAll(records: BookmarkRecord[]): Promise<void> {
    await writeJsonFile(BOOKMARKS_FILE, records);
  },
};
