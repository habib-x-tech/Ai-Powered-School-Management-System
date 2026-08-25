"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { GlassCard, PageHeader, EmptyState, LoadingState, KamLogo, StatusBadge } from "@/components/kam/primitives";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Camera, Mail, Phone, MapPin, Calendar, BookUser, Save, Loader2 } from "lucide-react";
import { apiPatch, apiUpload } from "@/hooks/use-api";
import { toast } from "sonner";

export function ProfileView() {
  const { user, refresh } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [photo, setPhoto] = useState(user?.photo ?? null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone ?? "");
      setPhoto(user.photo ?? null);
    }
  }, [user]);

  if (!user) return <EmptyState title="Not signed in" />;

  const initials = (user.name || "?").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    try {
      // Validate file size before upload
      if (file.size > 10 * 1024 * 1024) {
        toast.error("Image too large. Max 10MB.");
        return;
      }
      if (!file.type.startsWith("image/")) {
        toast.error("Please select an image file (JPG, PNG, WebP).");
        return;
      }
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "avatars");
      const res = await apiUpload("/api/upload", fd);
      const newPhotoUrl = res.url as string;
      setPhoto(newPhotoUrl);
      // Auto-save the new photo to the user's profile immediately
      await apiPatch("/api/profile", { photo: newPhotoUrl });
      await refresh();
      toast.success("Profile photo updated.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await apiPatch("/api/profile", { name, phone, photo });
      await refresh();
      toast.success("Profile updated successfully.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile" subtitle="Update your personal information and photo." />

      <div className="grid lg:grid-cols-3 gap-4">
        <GlassCard className="lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              {photo ? (
                <img src={photo} alt={user.name} className="h-24 w-24 rounded-2xl object-cover" />
              ) : (
                <Avatar className="h-24 w-24 rounded-2xl">
                  <AvatarFallback className="text-2xl bg-primary/15 text-primary">{initials}</AvatarFallback>
                </Avatar>
              )}
              <label className="absolute -bottom-1 -right-1 cursor-pointer rounded-xl bg-primary text-primary-foreground p-2 shadow-lg hover:opacity-90">
                <Camera className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadPhoto(f); }}
                  disabled={uploading}
                />
              </label>
            </div>
            <h2 className="mt-3 font-semibold text-lg">{user.name}</h2>
            <p className="text-xs text-muted-foreground">{user.email}</p>
            <div className="mt-2"><StatusBadge status={user.status} /></div>
            <div className="mt-3 text-[10px] text-muted-foreground capitalize">{user.role}</div>
            {uploading && <p className="text-[11px] text-primary mt-2 flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Uploading…</p>}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-2">
          <h3 className="font-semibold mb-4">Personal Information</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Full Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 glass-input" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Email</Label>
              <Input value={user.email} disabled className="mt-1 glass-input" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 glass-input" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Role</Label>
              <Input value={user.role} disabled className="mt-1 glass-input capitalize" />
            </div>
          </div>

          <Button onClick={save} disabled={saving} className="mt-5 w-full sm:w-auto">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
            Save Changes
          </Button>
        </GlassCard>
      </div>

      {user.role === "student" && (
        <GlassCard>
          <h3 className="font-semibold mb-4">Academic Details</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <InfoItem icon={<BookUser className="h-4 w-4" />} label="Admission No." value={user.admissionNo} />
            <InfoItem icon={<BookUser className="h-4 w-4" />} label="Roll Number" value={user.rollNumber} />
            <InfoItem icon={<BookUser className="h-4 w-4" />} label="Class" value={`${user.className}${user.sectionName ? ` (Sec ${user.sectionName})` : ""}`} />
            <InfoItem icon={<Mail className="h-4 w-4" />} label="Guardian Name" value={user.guardianName} />
            <InfoItem icon={<Phone className="h-4 w-4" />} label="Guardian Phone" value={user.guardianPhone} />
            <InfoItem icon={<Mail className="h-4 w-4" />} label="Guardian Email" value={user.guardianEmail} />
            <InfoItem icon={<Calendar className="h-4 w-4" />} label="Date of Birth" value={user.dateOfBirth ? new Date(user.dateOfBirth).toLocaleDateString() : null} />
            <InfoItem icon={<MapPin className="h-4 w-4" />} label="Address" value={user.address} />
            <InfoItem icon={<BookUser className="h-4 w-4" />} label="Blood Group" value={user.bloodGroup} />
          </div>
        </GlassCard>
      )}

      {user.role === "teacher" && (
        <GlassCard>
          <h3 className="font-semibold mb-4">Employment Details</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <InfoItem icon={<BookUser className="h-4 w-4" />} label="Employee No." value={user.employeeNo} />
            <InfoItem icon={<BookUser className="h-4 w-4" />} label="Designation" value={user.designation} />
            <InfoItem icon={<BookUser className="h-4 w-4" />} label="Qualifications" value={user.qualifications} />
            <InfoItem icon={<Calendar className="h-4 w-4" />} label="Joining Date" value={user.joiningDate ? new Date(user.joiningDate).toLocaleDateString() : null} />
            <InfoItem icon={<BookUser className="h-4 w-4" />} label="Class Teacher Of" value={user.classTeacherOfName} />
          </div>
        </GlassCard>
      )}
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null | undefined }) {
  return (
    <div className="glass-soft rounded-xl p-3">
      <div className="flex items-center gap-2 text-[10px] text-muted-foreground uppercase tracking-wider">
        {icon} {label}
      </div>
      <p className="mt-1 text-sm font-medium">{value ?? "—"}</p>
    </div>
  );
}
