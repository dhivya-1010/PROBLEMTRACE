import { CommentRecord } from "@/types";
import { mutateJsonFile, readJsonFile, writeJsonFile } from "@/lib/utils/jsonStore";

const COMMENTS_FILE = "comments.json";

export const commentRepository = {
  async findAll(): Promise<CommentRecord[]> {
    return readJsonFile<CommentRecord>(COMMENTS_FILE);
  },

  async findByPostId(postId: string): Promise<CommentRecord[]> {
    const comments = await readJsonFile<CommentRecord>(COMMENTS_FILE);
    return comments.filter((c) => c.postId === postId);
  },

  async findById(id: string): Promise<CommentRecord | undefined> {
    const comments = await readJsonFile<CommentRecord>(COMMENTS_FILE);
    return comments.find((c) => c.id === id);
  },

  async create(record: CommentRecord): Promise<CommentRecord> {
    return mutateJsonFile<CommentRecord, CommentRecord>(COMMENTS_FILE, (comments) => ({
      nextRecords: [record, ...comments],
      result: record,
    }));
  },

  async update(id: string, updater: (current: CommentRecord) => CommentRecord): Promise<CommentRecord | null> {
    return mutateJsonFile<CommentRecord, CommentRecord | null>(COMMENTS_FILE, (comments) => {
      const idx = comments.findIndex((c) => c.id === id);
      if (idx === -1) {
        return { nextRecords: comments, result: null };
      }
      const updated = updater(comments[idx]);
      const nextRecords = [...comments];
      nextRecords[idx] = updated;
      return { nextRecords, result: updated };
    });
  },

  async delete(id: string): Promise<boolean> {
    return mutateJsonFile<CommentRecord, boolean>(COMMENTS_FILE, (comments) => {
      const nextRecords = comments.filter((c) => c.id !== id);
      if (nextRecords.length === comments.length) {
        return { nextRecords: comments, result: false };
      }
      return { nextRecords, result: true };
    });
  },

  async deleteByPostId(postId: string): Promise<number> {
    return mutateJsonFile<CommentRecord, number>(COMMENTS_FILE, (comments) => {
      const nextRecords = comments.filter((c) => c.postId !== postId);
      return {
        nextRecords,
        result: comments.length - nextRecords.length,
      };
    });
  },

  async replaceAll(records: CommentRecord[]): Promise<void> {
    await writeJsonFile(COMMENTS_FILE, records);
  },
};
