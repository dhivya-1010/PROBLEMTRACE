import { LikeRecord } from "@/types";
import { mutateJsonFile, readJsonFile, writeJsonFile } from "@/lib/utils/jsonStore";

const LIKES_FILE = "likes.json";

export const likeRepository = {
  async findAll(): Promise<LikeRecord[]> {
    return readJsonFile<LikeRecord>(LIKES_FILE);
  },

  async findByPostId(postId: string): Promise<LikeRecord[]> {
    const likes = await readJsonFile<LikeRecord>(LIKES_FILE);
    return likes.filter((l) => l.postId === postId);
  },

  async findByPostAndUser(postId: string, userId: string): Promise<LikeRecord | undefined> {
    const likes = await readJsonFile<LikeRecord>(LIKES_FILE);
    return likes.find((l) => l.postId === postId && l.userId === userId);
  },

  async createIfNotExists(record: LikeRecord): Promise<{ created: boolean; record: LikeRecord }> {
    return mutateJsonFile<LikeRecord, { created: boolean; record: LikeRecord }>(LIKES_FILE, (likes) => {
      const existing = likes.find(
        (l) => l.postId === record.postId && l.userId === record.userId
      );
      if (existing) {
        return { nextRecords: likes, result: { created: false, record: existing } };
      }
      return { nextRecords: [...likes, record], result: { created: true, record } };
    });
  },

  async deleteByPostAndUser(postId: string, userId: string): Promise<boolean> {
    return mutateJsonFile<LikeRecord, boolean>(LIKES_FILE, (likes) => {
      const nextRecords = likes.filter(
        (l) => !(l.postId === postId && l.userId === userId)
      );
      if (nextRecords.length === likes.length) {
        return { nextRecords: likes, result: false };
      }
      return { nextRecords, result: true };
    });
  },

  async deleteByPostId(postId: string): Promise<number> {
    return mutateJsonFile<LikeRecord, number>(LIKES_FILE, (likes) => {
      const nextRecords = likes.filter((l) => l.postId !== postId);
      return {
        nextRecords,
        result: likes.length - nextRecords.length,
      };
    });
  },

  async replaceAll(records: LikeRecord[]): Promise<void> {
    await writeJsonFile(LIKES_FILE, records);
  },
};
