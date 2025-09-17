"use client"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Upload, X, Check } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface AvatarSelectorProps {
  currentAvatar?: string
  onAvatarChange: (avatarUrl: string) => void
  userId: string
}

// Predefined avatars - 5 male, 5 female
const PREDEFINED_AVATARS = [
  // Male avatars
  { id: 'male-1', name: 'Male Avatar 1', emoji: '👨', gender: 'male' },
  { id: 'male-2', name: 'Male Avatar 2', emoji: '👨‍💼', gender: 'male' },
  { id: 'male-3', name: 'Male Avatar 3', emoji: '👨‍🎓', gender: 'male' },
  { id: 'male-4', name: 'Male Avatar 4', emoji: '👨‍💻', gender: 'male' },
  { id: 'male-5', name: 'Male Avatar 5', emoji: '👨‍🔬', gender: 'male' },
  
  // Female avatars
  { id: 'female-1', name: 'Female Avatar 1', emoji: '👩', gender: 'female' },
  { id: 'female-2', name: 'Female Avatar 2', emoji: '👩‍💼', gender: 'female' },
  { id: 'female-3', name: 'Female Avatar 3', emoji: '👩‍🎓', gender: 'female' },
  { id: 'female-4', name: 'Female Avatar 4', emoji: '👩‍💻', gender: 'female' },
  { id: 'female-5', name: 'Female Avatar 5', emoji: '👩‍🔬', gender: 'female' },
]

export function AvatarSelector({ currentAvatar, onAvatarChange, userId }: AvatarSelectorProps) {
  const [selectedAvatar, setSelectedAvatar] = useState<string>(currentAvatar || '')
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const supabase = createClient()

  const handleAvatarSelect = (avatarId: string) => {
    setSelectedAvatar(avatarId)
    onAvatarChange(avatarId)
  }

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select an image file')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File size must be less than 5MB')
      return
    }

    setIsUploading(true)
    setUploadError(null)

    try {
      // Generate unique filename
      const fileExt = file.name.split('.').pop()
      const fileName = `${userId}-${Date.now()}.${fileExt}`
      const filePath = `avatars/${fileName}`

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) throw uploadError

      // Get public URL
      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      const avatarUrl = data.publicUrl
      setSelectedAvatar(avatarUrl)
      onAvatarChange(avatarUrl)
    } catch (error) {
      console.error('Error uploading avatar:', error)
      setUploadError('Failed to upload image. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }

  const isPredefinedAvatar = (avatarId: string) => {
    return PREDEFINED_AVATARS.some(avatar => avatar.id === avatarId)
  }

  const getAvatarDisplay = (avatarId: string) => {
    if (isPredefinedAvatar(avatarId)) {
      const avatar = PREDEFINED_AVATARS.find(a => a.id === avatarId)
      return avatar?.emoji || '👤'
    }
    return '📷' // Custom uploaded image
  }

  return (
    <div className="space-y-4">
      {/* Current Avatar Display */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-2xl">
          {getAvatarDisplay(selectedAvatar)}
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium">Current Avatar</p>
          <p className="text-xs text-muted-foreground">
            {isPredefinedAvatar(selectedAvatar) 
              ? 'Predefined avatar' 
              : 'Custom uploaded image'
            }
          </p>
        </div>
      </div>

      {/* Upload Section */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Upload Custom Image</label>
        <div className="flex items-center gap-2">
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            disabled={isUploading}
            className="hidden"
            id="avatar-upload"
          />
          <label
            htmlFor="avatar-upload"
            className="flex items-center gap-2 px-3 py-2 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            <span className="text-sm">
              {isUploading ? 'Uploading...' : 'Choose Image'}
            </span>
          </label>
        </div>
        {uploadError && (
          <p className="text-sm text-red-600">{uploadError}</p>
        )}
        <p className="text-xs text-muted-foreground">
          JPG, PNG up to 5MB
        </p>
      </div>

      {/* Predefined Avatars */}
      <div className="space-y-3">
        <div>
          <h4 className="text-sm font-medium mb-2">Male Avatars</h4>
          <div className="grid grid-cols-5 gap-2">
            {PREDEFINED_AVATARS.filter(avatar => avatar.gender === 'male').map((avatar) => (
              <button
                key={avatar.id}
                onClick={() => handleAvatarSelect(avatar.id)}
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center text-xl transition-all hover:scale-105 ${
                  selectedAvatar === avatar.id
                    ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                    : 'border-gray-200 hover:border-primary/50'
                }`}
                title={avatar.name}
              >
                {avatar.emoji}
                {selectedAvatar === avatar.id && (
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                    <Check className="h-2 w-2 text-white" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-medium mb-2">Female Avatars</h4>
          <div className="grid grid-cols-5 gap-2">
            {PREDEFINED_AVATARS.filter(avatar => avatar.gender === 'female').map((avatar) => (
              <button
                key={avatar.id}
                onClick={() => handleAvatarSelect(avatar.id)}
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center text-xl transition-all hover:scale-105 relative ${
                  selectedAvatar === avatar.id
                    ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                    : 'border-gray-200 hover:border-primary/50'
                }`}
                title={avatar.name}
              >
                {avatar.emoji}
                {selectedAvatar === avatar.id && (
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                    <Check className="h-2 w-2 text-white" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
