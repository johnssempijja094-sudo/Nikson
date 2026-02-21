export async function refineLyricsWithChatGPT(lyrics: string, instructions: string): Promise<string> {
  try {
    const response = await fetch('/api/refine-lyrics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ lyrics, instructions }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to refine lyrics');
    }

    const data = await response.json();
    return data.refinedLyrics;
  } catch (error) {
    console.error('Error refining lyrics:', error);
    throw error;
  }
}
