import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Check,
  ImagePlus,
  Mail,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Input from "../../components/common/Input";
import Loader from "../../components/common/Loader";
import Textarea from "../../components/common/Textarea";

import userService from "../../services/userService";
import useAuth from "../../hooks/useAuth";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

function getProfileData(result) {
  return result?.user || result?.profile || result;
}

function ProfileSettingsPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const { user, updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemovingAvatar, setIsRemovingAvatar] = useState(false);

  const [pageError, setPageError] = useState("");
  const [feedback, setFeedback] = useState(null);

  const avatarUrl = previewUrl || profile?.avatar || "";
  const displayName = name.trim() || "Your name";
  const initial = displayName.charAt(0).toUpperCase();

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setPageError("");

      try {
        const result = await userService.getProfile();
        const data = getProfileData(result);

        if (!isMounted) return;

        setProfile(data);
        setName(data.name || "");
        setBio(data.bio || "");
      } catch (error) {
        if (!isMounted) return;

        setPageError(getErrorMessage(error, "Unable to load your profile."));
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl("");
      return undefined;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const hasProfileChanges = useMemo(() => {
    if (!profile) return false;

    return (
      name.trim() !== (profile.name || "") || bio.trim() !== (profile.bio || "")
    );
  }, [profile, name, bio]);

  const hasChanges = hasProfileChanges || Boolean(selectedFile);

  const handleFileSelection = (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    setFeedback(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFeedback({
        type: "error",
        message: "Please select a JPG, PNG, or WebP image.",
      });
      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {
      setFeedback({
        type: "error",
        message: "Avatar image cannot exceed 5 MB.",
      });
      return;
    }

    setSelectedFile(file);
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedBio = bio.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setFeedback({
        type: "error",
        message: "Name must contain between 2 and 80 characters.",
      });
      return;
    }

    if (trimmedBio.length > 300) {
      setFeedback({
        type: "error",
        message: "Bio cannot exceed 300 characters.",
      });
      return;
    }

    if (!hasProfileChanges && !selectedFile) return;

    setIsSaving(true);
    setFeedback(null);

    try {
      let updatedProfile = profile;

      if (hasProfileChanges) {
        const result = await userService.updateProfile({
          name: trimmedName,
          bio: trimmedBio,
        });

        updatedProfile = {
          ...updatedProfile,
          ...getProfileData(result),
          name: getProfileData(result)?.name || trimmedName,
          bio: getProfileData(result)?.bio ?? trimmedBio,
        };

        setProfile(updatedProfile);
        setName(updatedProfile.name);
        setBio(updatedProfile.bio);
        updateUser(updatedProfile);
      }

      if (selectedFile) {
        setIsUploading(true);

        const result = await userService.uploadAvatar(selectedFile);
        const avatarData = getProfileData(result);

        updatedProfile = {
          ...updatedProfile,
          ...avatarData,
        };

        setProfile(updatedProfile);
        setSelectedFile(null);
        updateUser(updatedProfile);
      }

      setFeedback({
        type: "success",
        message: "Your profile has been saved successfully.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(
          error,
          "Unable to save your profile. Please try again.",
        ),
      });
    } finally {
      setIsSaving(false);
      setIsUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!profile?.avatar || isRemovingAvatar) return;

    const confirmed = window.confirm(
      "Are you sure you want to remove your profile picture?",
    );

    if (!confirmed) return;

    setIsRemovingAvatar(true);
    setFeedback(null);

    try {
      const result = await userService.removeAvatar();
      const avatarData = getProfileData(result);

      const updatedProfile = {
        ...profile,
        ...avatarData,
        avatar: null,
      };

      setProfile(updatedProfile);
      setSelectedFile(null);
      updateUser(updatedProfile);

      setFeedback({
        type: "success",
        message: "Your profile picture has been removed.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(
          error,
          "Unable to remove your profile picture.",
        ),
      });
    } finally {
      setIsRemovingAvatar(false);
    }
  };

  const handleDiscard = () => {
    if (!profile) return;

    setName(profile.name || "");
    setBio(profile.bio || "");
    setSelectedFile(null);
    setFeedback(null);
  };

  if (isLoading) {
    return <Loader label="Loading profile settings..." />;
  }

  if (pageError) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-5">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft size={17} />
          Back
        </Button>

        <Card>
          <div className="py-6 text-center">
            <p role="alert" className="text-sm text-danger">
              {pageError}
            </p>

            <Button
              className="mt-4"
              variant="outline"
              onClick={() => window.location.reload()}
            >
              Try again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!profile) {
    return (
      <Card>
        <p className="py-6 text-center text-sm text-muted-foreground">
          Your profile could not be found.
        </p>
      </Card>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={17} />
        Back
      </button>

      <section className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <UserRound size={26} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Personal preferences
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Profile settings
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage your personal information and profile picture.
          </p>
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-success/30 bg-success/10 text-success"
              : "border-danger/30 bg-danger/10 text-danger"
          }`}
        >
          {feedback.type === "success" ? (
            <Check size={18} className="mt-0.5 shrink-0" />
          ) : (
            <X size={18} className="mt-0.5 shrink-0" />
          )}

          <p className="flex-1">{feedback.message}</p>

          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="shrink-0 opacity-70 hover:opacity-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="space-y-6">
        <Card
          title="Profile picture"
          description="Choose a clear image so your teammates can recognize you."
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/10 text-3xl font-bold text-primary">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Profile preview"
                  className="size-full object-cover"
                />
              ) : (
                initial
              )}

              <span className="absolute bottom-1 right-1 flex size-7 items-center justify-center rounded-full border-2 border-card bg-primary text-white">
                <Camera size={13} />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-foreground">
                Your profile photo
              </h3>

              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                JPG, PNG, or WebP. Maximum file size: 5 MB.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelection}
                  className="hidden"
                  aria-label="Choose profile picture"
                />

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSaving || isRemovingAvatar}
                >
                  <ImagePlus size={16} />
                  {selectedFile ? "Choose another" : "Upload photo"}
                </Button>

                {profile.avatar && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-danger hover:bg-danger/10"
                    onClick={handleRemoveAvatar}
                    loading={isRemovingAvatar}
                    disabled={isSaving || isUploading}
                  >
                    <Trash2 size={15} />
                    Remove photo
                  </Button>
                )}
              </div>

              {selectedFile && (
                <p className="mt-3 break-all text-xs text-primary">
                  Selected: {selectedFile.name}
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card
          title="Personal information"
          description="Keep your profile information up to date for your workspace teammates."
        >
          <div className="space-y-5">
            <Input
              label="Full name"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your full name"
              minLength={2}
              maxLength={80}
              required
              disabled={isSaving}
              hint={`${name.length}/80 characters`}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="profile-email"
                className="block text-sm font-medium text-foreground"
              >
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                />

                <input
                  id="profile-email"
                  type="email"
                  value={profile.email || user?.email || ""}
                  readOnly
                  className="h-11 w-full cursor-not-allowed rounded-xl border border-border bg-muted/60 pl-10 pr-3.5 text-sm text-muted-foreground outline-none"
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Your account email cannot be changed from profile settings.
              </p>
            </div>

            <Textarea
              label="About you"
              name="bio"
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="Tell your teammates a little about yourself..."
              rows={5}
              maxLength={300}
              disabled={isSaving}
              hint={`${bio.length}/300 characters`}
            />
          </div>
        </Card>

        <Card
          title="Account information"
          description="Your account identity and security information."
        >
          <div className="flex items-start gap-3 rounded-xl bg-muted/50 p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success">
              <ShieldCheck size={19} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Account protected
              </p>

              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Your profile information is only accessible according to your
                WorkSync account and workspace permissions.
              </p>
            </div>
          </div>
        </Card>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={handleDiscard}
            disabled={!hasChanges || isSaving}
          >
            Discard changes
          </Button>

          <Button
            type="submit"
            loading={isSaving}
            disabled={!hasChanges || isRemovingAvatar}
          >
            <Save size={16} />
            {isUploading ? "Uploading photo..." : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default ProfileSettingsPage;
