import { FollowRecord } from "@/types";
import { mutateJsonFile, readJsonFile, writeJsonFile } from "@/lib/utils/jsonStore";

const FOLLOWS_FILE = "follows.json";

export const followRepository = {
  async findAll(): Promise<FollowRecord[]> {
    return readJsonFile<FollowRecord>(FOLLOWS_FILE);
  },

  async findByFollowerId(followerId: string): Promise<FollowRecord[]> {
    const follows = await readJsonFile<FollowRecord>(FOLLOWS_FILE);
    return follows.filter((f) => f.followerId === followerId);
  },

  async findByFollowingId(followingId: string): Promise<FollowRecord[]> {
    const follows = await readJsonFile<FollowRecord>(FOLLOWS_FILE);
    return follows.filter((f) => f.followingId === followingId);
  },

  async findPair(followerId: string, followingId: string): Promise<FollowRecord | undefined> {
    const follows = await readJsonFile<FollowRecord>(FOLLOWS_FILE);
    return follows.find(
      (f) => f.followerId === followerId && f.followingId === followingId
    );
  },

  async createIfNotExists(
    record: FollowRecord
  ): Promise<{ created: boolean; record: FollowRecord }> {
    return mutateJsonFile<FollowRecord, { created: boolean; record: FollowRecord }>(
      FOLLOWS_FILE,
      (follows) => {
        const existing = follows.find(
          (f) =>
            f.followerId === record.followerId &&
            f.followingId === record.followingId
        );
        if (existing) {
          return { nextRecords: follows, result: { created: false, record: existing } };
        }
        return {
          nextRecords: [...follows, record],
          result: { created: true, record },
        };
      }
    );
  },

  async deletePair(followerId: string, followingId: string): Promise<boolean> {
    return mutateJsonFile<FollowRecord, boolean>(FOLLOWS_FILE, (follows) => {
      const nextRecords = follows.filter(
        (f) => !(f.followerId === followerId && f.followingId === followingId)
      );
      if (nextRecords.length === follows.length) {
        return { nextRecords: follows, result: false };
      }
      return { nextRecords, result: true };
    });
  },

  async deleteForUser(userId: string): Promise<number> {
    return mutateJsonFile<FollowRecord, number>(FOLLOWS_FILE, (follows) => {
      const nextRecords = follows.filter(
        (f) => f.followerId !== userId && f.followingId !== userId
      );
      return {
        nextRecords,
        result: follows.length - nextRecords.length,
      };
    });
  },

  async replaceAll(records: FollowRecord[]): Promise<void> {
    await writeJsonFile(FOLLOWS_FILE, records);
  },
};
