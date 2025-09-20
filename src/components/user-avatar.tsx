"use client"

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getInitials } from '@/lib/utils'

interface UserAvatarProps {
  avatarUrl?: string | null
  displayName?: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

// Predefined avatar emojis
const PREDEFINED_AVATARS: Record<string, string> = {
  'male-1': '👨',
  'male-2': '👨‍💼',
  'male-3': '👨‍🎓',
  'male-4': '👨‍💻',
  'male-5': '👨‍🔬',
  'female-1': '👩',
  'female-2': '👩‍💼',
  'female-3': '👩‍🎓',
  'female-4': '👩‍💻',
  'female-5': '👩‍🔬',
}

const sizeClasses = {
  sm: 'h-6 w-6 text-xs',
  md: 'h-8 w-8 text-sm',
  lg: 'h-12 w-12 text-lg',
}

export function UserAvatar({ 
  avatarUrl, 
  displayName, 
  className = '',
  size = 'md' 
}: UserAvatarProps) {
  const getAvatarContent = () => {
    if (!avatarUrl) {
      return getInitials(displayName || 'U')
    }

    // Check if it's a predefined avatar
    if (PREDEFINED_AVATARS[avatarUrl]) {
      return PREDEFINED_AVATARS[avatarUrl]
    }

    // It's a custom uploaded image
    return null
  }

  const avatarContent = getAvatarContent()
  const isCustomImage = avatarUrl && !PREDEFINED_AVATARS[avatarUrl]

  return (
    <Avatar className={`${sizeClasses[size]} ${className}`}>
      {isCustomImage && (
        <AvatarImage 
          src={avatarUrl} 
          alt={displayName || 'User avatar'} 
        />
      )}
      <AvatarFallback className={`${sizeClasses[size]} bg-primary/10 text-primary`}>
        {avatarContent}
      </AvatarFallback>
    </Avatar>
  )
}
