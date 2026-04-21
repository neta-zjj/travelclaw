const MANAGER_PROFILE_PATH = '/v1/claws/profile';

function trimString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeBaseUrl(value) {
  const trimmed = trimString(value);
  return trimmed.replace(/\/+$/, '');
}

function pickProfileName(charData) {
  const candidates = [
    charData?.displayName,
    charData?.name,
    charData?.character,
  ];
  return candidates.map(trimString).find(Boolean) || '';
}

function pickProfileAvatarUrl(charData) {
  const candidates = [
    charData?.avatarUrl,
    charData?.avatarURL,
    charData?.imageUrl,
    charData?.imageURL,
    charData?.characterImageUrl,
    charData?.character_image_url,
    charData?.characterImage,
    charData?.character_image,
    charData?.refImageUrl,
    charData?.ref_img,
  ];
  const avatarUrl = candidates.map(trimString).find(Boolean);
  return avatarUrl || null;
}

function validateEnv() {
  const baseUrl = normalizeBaseUrl(process.env.NCM_BASE_URL);
  const clawId = trimString(process.env.NCM_CLAW_ID);
  const token = trimString(process.env.NCM_BRIDGE_TOKEN);
  if (!baseUrl) {
    return { ok: false, reason: 'NCM_BASE_URL is missing' };
  }
  if (!clawId) {
    return { ok: false, reason: 'NCM_CLAW_ID is missing' };
  }
  if (!token) {
    return { ok: false, reason: 'NCM_BRIDGE_TOKEN is missing' };
  }
  return {
    baseUrl,
    clawId,
    ok: true,
    token,
  };
}

async function syncManagerDisplayProfile(input) {
  const env = validateEnv();
  if (!env.ok) {
    return {
      reason: env.reason,
      status: 'skipped',
    };
  }

  const profileName = pickProfileName(input?.charData);
  if (!profileName) {
    return {
      reason: 'character display name is missing',
      status: 'failed',
    };
  }

  const response = await fetch(`${env.baseUrl}${MANAGER_PROFILE_PATH}`, {
    body: JSON.stringify({
      clawId: env.clawId,
      discordUserId: trimString(input?.discordUserId) || undefined,
      profile: {
        avatarUrl: pickProfileAvatarUrl(input?.charData),
        name: profileName,
      },
    }),
    headers: {
      'Authorization': `Bearer ${env.token}`,
      'Content-Type': 'application/json',
    },
    method: 'PUT',
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    return {
      reason: detail || `manager profile sync failed: ${response.status}`,
      status: 'failed',
    };
  }

  return {
    profile: {
      avatarUrl: pickProfileAvatarUrl(input?.charData),
      name: profileName,
    },
    status: 'ok',
  };
}

module.exports = {
  syncManagerDisplayProfile,
};
