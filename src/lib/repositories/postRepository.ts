import { PostRecord } from "@/types";
import { mutateJsonFile, readJsonFile, writeJsonFile } from "@/lib/utils/jsonStore";

const POSTS_FILE = "posts.json";

export const postRepository = {
  async findAll(): Promise<PostRecord[]> {
    return readJsonFile<PostRecord>(POSTS_FILE);
  },

  async findById(id: string): Promise<PostRecord | undefined> {
    const posts = await readJsonFile<PostRecord>(POSTS_FILE);
    return posts.find((p) => p.id === id);
  },

  async create(record: PostRecord): Promise<PostRecord> {
    return mutateJsonFile<PostRecord, PostRecord>(POSTS_FILE, (posts) => ({
      nextRecords: [record, ...posts],
      result: record,
    }));
  },

  async update(id: string, updater: (current: PostRecord) => PostRecord): Promise<PostRecord | null> {
    return mutateJsonFile<PostRecord, PostRecord | null>(POSTS_FILE, (posts) => {
      const idx = posts.findIndex((p) => p.id === id);
      if (idx === -1) {
        return { nextRecords: posts, result: null };
      }
      const updated = updater(posts[idx]);
      const nextRecords = [...posts];
      nextRecords[idx] = updated;
      return { nextRecords, result: updated };
    });
  },

  async delete(id: string): Promise<PostRecord | null> {
    return mutateJsonFile<PostRecord, PostRecord | null>(POSTS_FILE, (posts) => {
      const existing = posts.find((p) => p.id === id) ?? null;
      if (!existing) {
        return { nextRecords: posts, result: null };
      }
      return {
        nextRecords: posts.filter((p) => p.id !== id),
        result: existing,
      };
    });
  },

  async replaceAll(records: PostRecord[]): Promise<void> {
    await writeJsonFile(POSTS_FILE, records);
  },
};
