'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FeedbackTab } from './feedback-tab';
import { StatsTab } from './stats-tab';
import { UsersTab } from './users-tab';

export function AdminPanel({ currentUserId }: { currentUserId: string }) {
  return (
    <Tabs defaultValue="stats" className="gap-6">
      <TabsList>
        <TabsTrigger value="stats">Thống kê</TabsTrigger>
        <TabsTrigger value="users">Người dùng</TabsTrigger>
        <TabsTrigger value="feedback">Phản hồi</TabsTrigger>
      </TabsList>
      <TabsContent value="stats">
        <StatsTab />
      </TabsContent>
      <TabsContent value="users">
        <UsersTab currentUserId={currentUserId} />
      </TabsContent>
      <TabsContent value="feedback">
        <FeedbackTab />
      </TabsContent>
    </Tabs>
  );
}
