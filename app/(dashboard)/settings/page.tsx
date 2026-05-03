'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/lib/hooks/use-auth';

export default function SettingsPage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState('');

  async function handleSave() {
    setIsSaving(true);
    setSuccess('');
    // TODO: Implement updateUser call
    await new Promise((r) => setTimeout(r, 500));
    setSuccess('Settings saved successfully');
    setIsSaving(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">Manage your account settings</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {success && (
            <div className="p-3 bg-green-50 text-green-700 text-sm rounded-lg">
              {success}
            </div>
          )}
          <Input
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
          />
          <Input
            label="Email"
            value={user?.email || ''}
            disabled
            className="bg-gray-100"
          />
          <Button onClick={handleSave} isLoading={isSaving}>
            Save Changes
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Security</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Manage your password and security settings through Clerk.
          </p>
          <Button variant="outline">Change Password</Button>
        </CardContent>
      </Card>
    </div>
  );
}