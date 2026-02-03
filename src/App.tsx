import { useState, useEffect, useRef } from 'react'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Shuffle,
  Search,
  MessageSquare,
  Send,
  Users,
} from 'lucide-react'
import './App.css'
import { io } from 'socket.io-client'

// Connect to the server (Production URL or fallback to localhost)
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001'
const socket = io(SOCKET_URL, { autoConnect: false })

interface Song {
  id: number;
  title: string;
  artist: string;
  album: string;
  duration: string;
  cover: string;
  audioUrl: string;
  lyrics?: { time: number; text: string }[];
  lyricColor?: string;
  isSynced?: boolean;
}

// Use a beautiful SVG music visual for all songs
const defaultCover = "/music-visual.svg";
// TODO: Place your real mp3 files in the public folder and update each song's audioUrl
const defaultAudio = "/Prateek_Kuhad_-_cold_mess_(mp3.pm).mp3";
const songs: Song[] = [
  {
    id: 1,
    title: "Lovers Rock",
    artist: "TV Girl",
    album: "French Exit",
    duration: "3:33",
    cover: "/lovers-rock-cover.png",
    audioUrl: "/TV Girl - Lovers Rock.mp3",
    lyricColor: "#ff1a4a", // Official Lovers Rock Red-Pink
    isSynced: true,
    lyrics: [
      { time: 10.63, text: "Are you sick of me?" },
      { time: 15.21, text: "Would you like to be?" },
      { time: 17.82, text: "I'm tryna tell you something" },
      { time: 21.36, text: "Something that I already said" },
      { time: 28.67, text: "You like the pretty boy" },
      { time: 33.48, text: "With a pretty voice" },
      { time: 36.09, text: "Who's tryna sell you something" },
      { time: 39.63, text: "Something that you already have" },
      { time: 45.85, text: "But if you're too drunk to drive" },
      { time: 48.35, text: "And the music is right" },
      { time: 50.93, text: "She might let you stay" },
      { time: 53.23, text: "But just for the night" },
      { time: 54.97, text: "And if she grabs for your hand" },
      { time: 57.83, text: "And drags you along" },
      { time: 60.02, text: "She might wanna kiss" },
      { time: 61.85, text: "Before the end of the song" },
      { time: 64.13, text: "Because love can burn like a cigarette" },
      { time: 72.72, text: "And leave you alone with nothing" },
      { time: 77.25, text: "And leave you alone with nothing" },
      { time: 83.80, text: "While the others talked" },
      { time: 87.18, text: "We were listening to Lovers' Rock" },
      { time: 91.79, text: "In her bedroom" },
      { time: 96.41, text: "In her bedroom" },
      { time: 101.86, text: "And if you start to kiss" },
      { time: 106.63, text: "And the record skips" },
      { time: 110.00, text: "Flip it over" },
      { time: 113.80, text: "And sit a little closer" },
      { time: 118.92, text: "But if you're too drunk to drive" },
      { time: 121.54, text: "And the music is right" },
      { time: 124.06, text: "She might let you stay" },
      { time: 126.35, text: "But just for the night" },
      { time: 128.14, text: "And if she grabs for your hand" },
      { time: 130.93, text: "And drags you along" },
      { time: 133.24, text: "She might want a kiss" },
      { time: 134.99, text: "Before the end of the song" },
      { time: 137.27, text: "Because love can burn like a cigarette" },
      { time: 145.84, text: "And leave you alone with nothing" },
      { time: 150.40, text: "And leave you alone with nothing" },
      { time: 183.04, text: "Because love can burn like a cigarette" },
      { time: 191.51, text: "And leave you alone with nothing" },
      { time: 196.09, text: "And leave you alone with nothing" }
    ]
  },
  {
    id: 2,
    title: "cold/mess",
    artist: "Prateek Kuhad",
    album: "cold/mess",
    duration: "4:32",
    cover: "/cold-mess-cover.png",
    audioUrl: "/Prateek_Kuhad_-_cold_mess_(mp3.pm).mp3",
    lyricColor: "#bbf7ff", // Ice Blue
    isSynced: true,
    lyrics: [
      { time: 8.54, text: "When I feel cold" },
      { time: 13.29, text: "I'll keep you close" },
      { time: 18.53, text: "And if I could hold you" },
      { time: 23.37, text: "And take you home" },
      { time: 28.23, text: "When at night" },
      { time: 33.05, text: "Your toes touch mine" },
      { time: 37.96, text: "I'll sing you to sleep" },
      { time: 42.88, text: "If you were mine to keep" },
      { time: 49.32, text: "I wish I could leave you my love but my heart is a mess" },
      { time: 58.95, text: "My days they begin with your name and nights end with your breath" },
      { time: 68.31, text: "I wish I could leave you my love but my heart is a mess" },
      { time: 78.45, text: "My days they begin with your name and nights end with your breath" },
      { time: 88.03, text: "With your breath" },
      { time: 92.34, text: "To sway just like" },
      { time: 97.17, text: "It was Friday night" },
      { time: 102.15, text: "And all the lights" },
      { time: 107.04, text: "Will blind me dry" },
      { time: 112.04, text: "And my lullaby" },
      { time: 117.08, text: "Is your sigh" },
      { time: 121.94, text: "And I can feel it" },
      { time: 126.94, text: "When you cry" },
      { time: 133.11, text: "I wish I could leave you my love but my heart is a mess" },
      { time: 142.71, text: "My days they begin with your name and nights end with your breath" },
      { time: 152.56, text: "I wish I could leave you my love but my heart is a mess" },
      { time: 162.66, text: "My days they begin with your name and nights end with your breath" },
      { time: 172.18, text: "With your breath" },
      { time: 197.20, text: "I wish I could leave you my love but my heart is a mess" },
      { time: 206.84, text: "My days they begin with your name and nights end with your breath" },
      { time: 216.74, text: "I wish I could leave you my love but my heart is a mess" },
      { time: 226.74, text: "My days they begin with your name and nights end with your breath" },
      { time: 236.43, text: "With your breath" },
      { time: 240.62, text: "When I feel cold" },
      { time: 245.69, text: "I keep you close" },
      { time: 251.03, text: "And if I could hold you" },
      { time: 256.26, text: "And take you home" },
      { time: 261.01, text: "And if I could hold you" },
      { time: 266.26, text: "And take you home" }
    ]
  },
  {
    id: 3,
    title: "co2",
    artist: "Prateek Kuhad",
    album: "The Way That Lovers Do",
    duration: "3:45",
    cover: "/co2-cover.png",
    audioUrl: "/Prateek Kuhad - Co2 (Official Audio).mp3",
    lyricColor: "#fdf1d6", // Warm Cream from the background wash
    isSynced: true,
    lyrics: [
      { time: 1.00, text: "Maybe I was wrong and you were right" },
      { time: 3.75, text: "But I don't really wanna have this fight" },
      { time: 6.90, text: "I just wanna feel like I belong" },
      { time: 12.66, text: "And every time my heart swings back to you" },
      { time: 15.82, text: "You are my morning and my truth" },
      { time: 18.63, text: "And all that I can do is sing this song" },
      { time: 23.02, text: "It ain't that long, hm" },
      { time: 27.53, text: "And nothing says \"I love you\" like your eyes" },
      { time: 30.10, text: "Fill my lips with carbon dioxide" },
      { time: 33.56, text: "I just wanna feel like I deserve you" },
      { time: 37.05, text: "'Cause you deserve me" },
      { time: 39.45, text: "Baby, it's the way that you can see" },
      { time: 42.01, text: "What I miss and what I can never be" },
      { time: 45.35, text: "I just wanna feel like I deserve you" },
      { time: 48.85, text: "'Cause you deserve me" },
      { time: 51.31, text: "Maybe you were wrong and I was right" },
      { time: 54.00, text: "I don't care, won't you stay another night?" },
      { time: 57.21, text: "I just need some time to be myself" },
      { time: 63.06, text: "I couldn't say \"I need you\" on that night" },
      { time: 65.78, text: "When you left and I lost all track of time" },
      { time: 69.08, text: "I just want you close so I can feel you" },
      { time: 73.31, text: "Can you feel me? Mm" },
      { time: 77.77, text: "And nothing says \"I love you\" like the words" },
      { time: 80.53, text: "That were never said, but could be heard" },
      { time: 83.68, text: "If only there was peace around us, baby" },
      { time: 87.44, text: "You would hear me" },
      { time: 89.79, text: "And maybe it's the way that lovers do" },
      { time: 92.39, text: "I just want for me what I want for you" },
      { time: 95.77, text: "Only with the sun above us maybe" },
      { time: 99.26, text: "You would see me" },
      { time: 101.60, text: "Mm, mm, mm" },
      { time: 116.37, text: "And even if you leave, I may be fine" },
      { time: 119.05, text: "'Cause my heart, it has its own design" },
      { time: 122.25, text: "And even if you never see it, baby" },
      { time: 126.00, text: "You're all that I need" },
      { time: 128.36, text: "Maybe it's the silence in your eyes" },
      { time: 131.36, text: "Maybe it's the lilac when you're shy" },
      { time: 134.25, text: "Maybe it's the mystery of your love" },
      { time: 136.84, text: "All I need is a sign from the stars above" },
      { time: 140.19, text: "Maybe it's the way that you breathe in me" },
      { time: 143.20, text: "Maybe it's the man that you see in me" },
      { time: 146.14, text: "Maybe it's the fragrance of your hair" },
      { time: 148.95, text: "Yeah, I just wanna kiss you when you're there" },
      { time: 151.95, text: "I just want you all around me, baby" },
      { time: 155.44, text: "Can we make that happen, please?" }
    ]
  },
  {
    id: 4,
    title: "Yellow",
    artist: "Coldplay",
    album: "Parachutes",
    duration: "4:26",
    cover: "/yellow-cover.png",
    audioUrl: "/Coldplay - Yellow (Official Video).mp3",
    lyricColor: "#b8860b", // Dark Goldenrod from the Parachutes globe shadow
    isSynced: true,
    lyrics: [
      { time: 33.67, text: "Look at the stars" },
      { time: 36.43, text: "Look how they shine for you" },
      { time: 41.94, text: "And everything you do" },
      { time: 47.46, text: "Yeah they were all yellow" },
      { time: 50.29, text: "I came along" },
      { time: 52.96, text: "I wrote a song for you" },
      { time: 58.53, text: "And all the things you do" },
      { time: 64.18, text: "And it was called yellow" },
      { time: 69.58, text: "So then I took my turn" },
      { time: 75.17, text: "Oh what a thing to have done" },
      { time: 80.60, text: "And it was all yellow" },
      { time: 89.32, text: "Your skin" },
      { time: 91.68, text: "Oh yeah your skin and bones" },
      { time: 94.86, text: "Turn into something beautiful" },
      { time: 100.06, text: "You know you know I love you so" },
      { time: 108.33, text: "You know I love you so" },
      { time: 133.45, text: "I swam across" },
      { time: 135.97, text: "I jumped across for you" },
      { time: 141.60, text: "Oh what a thing to do" },
      { time: 147.16, text: "'Cause you were all yellow" },
      { time: 149.93, text: "I drew a line" },
      { time: 152.56, text: "I drew a line for you" },
      { time: 158.14, text: "Oh what a thing to do" },
      { time: 163.79, text: "And it was all yellow" },
      { time: 172.28, text: "Your skin" },
      { time: 174.69, text: "Oh yeah your skin and bones" },
      { time: 177.68, text: "Turn into something beautiful" },
      { time: 183.16, text: "And you know" },
      { time: 185.65, text: "For you I'd bleed myself dry" },
      { time: 191.30, text: "For you I'd bleed myself dry" },
      { time: 215.87, text: "It's true" },
      { time: 219.26, text: "Look how they shine for you" },
      { time: 224.53, text: "Look how they shine for you" },
      { time: 230.03, text: "Look how they shine for" },
      { time: 235.57, text: "Look how they shine for you" },
      { time: 241.09, text: "Look how they shine for you" },
      { time: 246.63, text: "Look how they shine" },
      { time: 249.47, text: "Look at the stars" },
      { time: 252.20, text: "Look how they shine for you" },
      { time: 257.94, text: "And all the things that you do" }
    ]
  },
  {
    id: 5,
    title: "I Love You So",
    artist: "The Walters",
    album: "Songs for Dads",
    duration: "2:52",
    cover: "/i-love-you-so-cover.png",
    audioUrl: "/The Walters -- I Love You So.mp3",
    lyricColor: "#fbf8e4", // Songs for Dads Off-White
    isSynced: true,
    lyrics: [
      { time: 13.60, text: "I just need someone in my life to give it structure" },
      { time: 19.70, text: "To handle all the selfish ways I'd spend my time without her" },
      { time: 25.97, text: "You're everything I want, but I can't deal with all your lovers" },
      { time: 31.30, text: "You're saying I'm the one, but it's your actions that speak louder" },
      { time: 38.74, text: "Giving me love when you are down and need another" },
      { time: 44.82, text: "I've gotta get away and let you go, I've gotta get over" },
      { time: 51.00, text: "But I love you so" },
      { time: 57.60, text: "I love you so" },
      { time: 63.85, text: "I love you so" },
      { time: 70.25, text: "I love you so" },
      { time: 74.62, text: "I'm gonna pack my things and leave you behind" },
      { time: 80.88, text: "This feeling's old and I know that I've made up my mind" },
      { time: 87.00, text: "I hope you feel what I felt when you shattered my soul" },
      { time: 93.45, text: "'Cause you were cruel and I'm a fool" },
      { time: 96.77, text: "So please let me go" },
      { time: 101.35, text: "But I love you so (please let me go)" },
      { time: 108.05, text: "I love you so (please let me go)" },
      { time: 114.40, text: "I love you so (please let me go)" },
      { time: 120.60, text: "I love you so" }
    ]
  },
  {
    id: 6,
    title: "Apocalypse",
    artist: "Cigarettes After Sex",
    album: "Cigarettes After Sex",
    duration: "4:50",
    cover: "/apocalypse-cover.png",
    audioUrl: "/Apocalypse - Cigarettes After Sex.mp3",
    lyricColor: "#ffffff", // Smoky Ethereal White
    isSynced: true,
    lyrics: [
      { time: 34.11, text: "You leapt from crumbling bridges" },
      { time: 36.77, text: "Watching cityscapes turn to dust" },
      { time: 44.22, text: "Filming helicopters crashing in the ocean from way above" },
      { time: 54.86, text: "Got the music in you, baby, tell me why" },
      { time: 60.05, text: "Got the music in you, baby, tell me why" },
      { time: 65.17, text: "You've been locked in here forever and you just can't say goodbye" },
      { time: 76.00, text: "Kisses on the foreheads of the lovers wrapped in your arms" },
      { time: 85.41, text: "You've been hiding them in hollowed out pianos left in the dark" },
      { time: 95.97, text: "Got the music in you, baby, tell me why" },
      { time: 101.11, text: "Got the music in you, baby, tell me why" },
      { time: 106.14, text: "You've been locked in here forever and you just can't say goodbye" },
      { time: 117.82, text: "Your lips, my lips, apocalypse" },
      { time: 128.11, text: "Your lips, my lips, apocalypse" },
      { time: 136.59, text: "Go and sneak us through the rivers" },
      { time: 139.39, text: "Flood is rising up on your knees, oh, please" },
      { time: 147.72, text: "Come on and haunt me, I know you want me" },
      { time: 152.74, text: "Come on and haunt me" },
      { time: 157.14, text: "Sharing all your secrets with each other since you were kids" },
      { time: 166.49, text: "Sleeping soundly with the locket that she gave you clutched in your fist" },
      { time: 177.02, text: "Got the music in you, baby, tell me why" },
      { time: 182.12, text: "Got the music in you, baby, tell me why" },
      { time: 187.07, text: "You've been locked in here forever and you just can't say goodbye" },
      { time: 207.08, text: "You've been locked in here forever and you just can't say goodbye" },
      { time: 240.05, text: "When you're all alone, I will reach for you" },
      { time: 250.02, text: "When you're feeling low, I will be there too" }
    ]
  },
  {
    id: 7,
    title: "Tune Kaha",
    artist: "Prateek Kuhad",
    album: "Tokens & Charms",
    duration: "3:22",
    cover: "/tune-kaha-cover.png",
    audioUrl: "/Prateek Kuhad - Tune Kaha  Official Music Video.mp3",
    lyricColor: "#95d5b2", // Seafoam Green from the poster background
    isSynced: true,
    lyrics: [
      { time: 13.44, text: "Tere hawale hai yeh zindagi meri" },
      { time: 18.64, text: "Tere ujale se sab raahe hai yaha" },
      { time: 23.72, text: "Apne naseeb ka main badshah nahi" },
      { time: 28.79, text: "Tu meri shaam hai" },
      { time: 30.95, text: "Tu hi meri subah" },
      { time: 32.74, text: "Tune kaha maine sunn lia" },
      { time: 37.99, text: "Tune kaha maine sunn lia" },
      { time: 43.15, text: "Tune kaha maine sunn lia" },
      { time: 48.52, text: "Tune kaha maine sunn lia" },
      { time: 65.35, text: "Shor aya aise toh" },
      { time: 67.54, text: "Tu befikar hai kyu" },
      { time: 70.61, text: "Sharmai manzile tu bekhabar hai kyo" },
      { time: 75.58, text: "Rango se dosti hai maine bhi kari" },
      { time: 80.73, text: "Kya hai tu sochati mujhko bhi toh bata" },
      { time: 84.41, text: "Tune kaha maine sunn lia" },
      { time: 89.80, text: "Tune kaha maine sunn lia" },
      { time: 94.90, text: "Tune kaha maine sunn lia" },
      { time: 99.95, text: "Tune kaha maine sunn lia" },
      { time: 116.11, text: "Phikar ke din aur raatein" },
      { time: 121.45, text: "Dhal gaya suraj kaha" },
      { time: 126.33, text: "Phizool ki thi baatein" },
      { time: 131.64, text: "Kho gaye the hum jane kaha" },
      { time: 138.23, text: "Tune kaha maine sunn lia" },
      { time: 143.90, text: "Tune kaha maine sunn lia" },
      { time: 161.03, text: "Rozana meri toh hai daastan nayi" },
      { time: 166.05, text: "Purze poorane hai par" },
      { time: 168.35, text: "Shauk hai kayee" },
      { time: 171.12, text: "Taaron ki roshni ne dikhaya raasta" },
      { time: 176.30, text: "Par main mukar gaya tu sath jo yahi" },
      { time: 180.05, text: "Tune kaha maine sunn lia" },
      { time: 185.34, text: "Tune kaha maine sunn lia" },
      { time: 190.36, text: "Tune kaha maine sunn lia" },
      { time: 195.43, text: "Tune kaha maine sunn lia" }
    ]
  },
  {
    id: 8,
    title: "Yeh Pal",
    artist: "Prateek Kuhad",
    album: "Silhouettes",
    duration: "4:52",
    cover: "/yeh-pal-cover.png",
    audioUrl: "/Prateek Kuhad - Yeh Pal (Live From Silhouettes Tour).mp3",
    lyricColor: "#ffffff",
    isSynced: true,
    lyrics: [
      { time: 0, text: "this was from a live event" }
    ]
  },
  {
    id: 9,
    title: "Fix You",
    artist: "Coldplay",
    album: "X&Y",
    duration: "4:55",
    cover: "/fix-you-cover.png",
    audioUrl: "/Coldplay - Fix You (Official Video) - Coldplay.mp3",
    lyricColor: "#ffffff",
    isSynced: true,
    lyrics: [
      { time: 11.42, text: "When you try your best, but you don't succeed" },
      { time: 18.40, text: "When you get what you want but not what you need" },
      { time: 25.52, text: "When you feel so tired, but you can't sleep" },
      { time: 31.85, text: "Stuck in reverse" },
      { time: 39.48, text: "And the tears come streaming down your face" },
      { time: 46.63, text: "When you lose something, you can't replace" },
      { time: 53.53, text: "When you love someone, but it goes to waste" },
      { time: 59.98, text: "Could it be worse?" },
      { time: 70.21, text: "Lights will guide you home" },
      { time: 77.10, text: "And ignite your bones" },
      { time: 83.96, text: "And I will try to fix you" },
      { time: 103.24, text: "And high up above or down below" },
      { time: 110.19, text: "When you're too in love to let it go" },
      { time: 116.89, text: "But if you never try, you'll never know" },
      { time: 123.42, text: "Just what you're worth" },
      { time: 133.47, text: "Lights will guide you home" },
      { time: 140.56, text: "And ignite your bones" },
      { time: 147.37, text: "And I will try to fix you" },
      { time: 209.08, text: "Tears stream down your face" },
      { time: 215.00, text: "When you lose something, you cannot replace" },
      { time: 222.73, text: "Tears stream down your face and I" },
      { time: 236.65, text: "Tears stream down your face" },
      { time: 242.47, text: "I promise you, I will learn from my mistakes" },
      { time: 250.32, text: "Tears stream down your face and I" },
      { time: 263.99, text: "Lights will guide you home" },
      { time: 270.68, text: "And ignite your bones" },
      { time: 277.64, text: "And I will try to fix you" }
    ]
  },
  {
    id: 10,
    title: "Dark Red",
    artist: "Steve Lacy",
    album: "Steve Lacy's Demo",
    duration: "2:53",
    cover: "/dark-red-cover.png",
    audioUrl: "/Dark Red - Steve Lacy.mp3",
    lyricColor: "#a41c1c", // Dark Red from the cover/title
    isSynced: true,
    lyrics: [
      { time: 11.51, text: "Something bad is 'bout to happen to me" },
      { time: 17.10, text: "I don't know it, but I feel it coming" },
      { time: 22.57, text: "Might be so sad, might leave my nose running" },
      { time: 27.35, text: "I just hope she don't wanna leave me" },
      { time: 33.34, text: "Don't you give me up, please don't give up" },
      { time: 38.66, text: "Honey, I belong with you, and only you, baby" },
      { time: 45.20, text: "Only you, my girl, only you, babe (you)" },
      { time: 48.11, text: "Only you, darling, only you, babe (you)" },
      { time: 50.77, text: "Only you, my girl, only you, babe (you)" },
      { time: 53.68, text: "Only you, darling, only you" },
      { time: 56.34, text: "Something bad is 'bout to happen to me" },
      { time: 61.66, text: "Why I feel this way, I don't know, baby" },
      { time: 67.23, text: "I think of her so much, it drives me crazy" },
      { time: 72.01, text: "I just don't want her to leave me" },
      { time: 77.86, text: "Don't you give me up, please don't give up" },
      { time: 83.44, text: "Honey, I belong with you and only you, baby" },
      { time: 89.72, text: "Only you, my girl, only you, babe (you)" },
      { time: 92.78, text: "Only you, darling, only you, babe (you)" },
      { time: 95.18, text: "Only you, my girl, only you, babe (you)" },
      { time: 98.52, text: "Only you, darling, only you" },
      { time: 122.64, text: "What if she's fine?" },
      { time: 125.36, text: "It's my mind that's wrong" },
      { time: 128.01, text: "And I just let bad thoughts" },
      { time: 130.94, text: "Linger for far too long" },
      { time: 134.13, text: "What if (if) she's fine? (Fine)" },
      { time: 136.66, text: "It's my mind that's wrong" },
      { time: 139.59, text: "And I just (just) let bad thoughts (thoughts)" },
      { time: 142.24, text: "Linger for far too long" },
      { time: 144.51, text: "Don't you give me up, please don't give up" },
      { time: 150.35, text: "Honey, I belong, with you, only you, baby" },
      { time: 157.14, text: "Only you, my girl, only you, babe (you)" },
      { time: 159.79, text: "Only you, darling, only you, babe (you)" },
      { time: 162.44, text: "Only you, my girl, only you, babe (you)" },
      { time: 165.52, text: "Only you, darling, only you" }
    ]
  },
  {
    id: 11,
    title: "SLOW DANCING IN THE DARK",
    artist: "Joji",
    album: "BALLADS 1",
    duration: "3:29",
    cover: "/slow-dancing-cover.png",
    audioUrl: "/SLOW DANCING IN THE DARK - Joji.mp3",
    lyricColor: "#4cc9f0", // Deep Cyan from the jacket and rain reflections
    isSynced: true,
    lyrics: [
      { time: 21.01, text: "I don't want a friend (Just me)" },
      { time: 25.10, text: "I want my life in two (My life in two)" },
      { time: 29.67, text: "(Please one more night)" },
      { time: 30.97, text: "Waiting to get there" },
      { time: 34.70, text: "Waiting for you (Waiting for you)" },
      { time: 39.36, text: "(Just one more night)" },
      { time: 42.06, text: "(I done fight it all night)" },
      { time: 44.44, text: "When I'm around slow dancing in the dark" },
      { time: 50.41, text: "Don't follow me, you'll end up in my arms" },
      { time: 55.32, text: "You done made up your mind" },
      { time: 57.96, text: "I don't need no more signs" },
      { time: 61.13, text: "Can you?" },
      { time: 62.90, text: "Can you?" },
      { time: 64.29, text: "Give me reasons we should be complete" },
      { time: 72.57, text: "You should be with him, I can't compete" },
      { time: 77.98, text: "You looked at me like I was someone else, oh well" },
      { time: 84.74, text: "Can't you see?" },
      { time: 88.94, text: "I don't wanna slow dance" },
      { time: 95.62, text: "In the dark, dark" },
      { time: 108.27, text: "When you gotta run" },
      { time: 111.30, text: "Just hear my voice in you (My voice in you)" },
      { time: 117.27, text: "Shutting me out of you (shutting me out of you)" },
      { time: 122.33, text: "Doing so great (So great, so great)" },
      { time: 126.11, text: "You" },
      { time: 129.28, text: "Used to be the one to hold you when you fall" },
      { time: 136.93, text: "Yeah, yeah, yeah (When you fall, when you fall)" },
      { time: 138.89, text: "I don't fuck with your tone (I don't fuck with your tone)" },
      { time: 141.73, text: "I don't wanna go home (I don't wanna go home)" },
      { time: 144.19, text: "Can it be one night?" },
      { time: 146.40, text: "Can you?" },
      { time: 149.14, text: "Can you?" },
      { time: 153.05, text: "Give me reasons we should be complete" },
      { time: 158.64, text: "You should be with him, I can't compete" },
      { time: 164.11, text: "You looked at me like I was someone else, oh well" },
      { time: 171.22, text: "Can't you see?" },
      { time: 176.49, text: "I don't wanna slow dance (I don't wanna slow dance)" },
      { time: 181.89, text: "In the dark, dark" },
      { time: 192.69, text: "In the dark, dark" },
      { time: 202.69, text: "In the dark, dark" }
    ]
  },
  {
    id: 12,
    title: "Sparks",
    artist: "Coldplay",
    album: "Parachutes",
    duration: "3:47",
    cover: "/sparks-cover.png",
    audioUrl: "/Sparks - Coldplay.mp3",
    lyricColor: "#cccccc", // Silver from the monochromatic cover
    isSynced: true,
    lyrics: [
      { time: 32.43, text: "Did I drive you away?" },
      { time: 38.17, text: "I know what you'll say" },
      { time: 41.32, text: "You say, \"Oh, sing one you know\"" },
      { time: 53.80, text: "But I promise you this" },
      { time: 59.10, text: "I'll always look out for you" },
      { time: 66.95, text: "Yeah, that's what I'll do" },
      { time: 72.91, text: "I say, oh" },
      { time: 83.19, text: "I say, oh" },
      { time: 116.61, text: "My heart is yours" },
      { time: 121.73, text: "It's you that I hold on to" },
      { time: 129.57, text: "Yeah, that's what I do" },
      { time: 137.24, text: "And I know I was wrong" },
      { time: 142.56, text: "But I won't let you down" },
      { time: 146.52, text: "Oh yeah, I will, yeah" },
      { time: 149.18, text: "I will, yes, I will, yeah" },
      { time: 156.27, text: "I said, oh" },
      { time: 166.71, text: "I cry, oh" },
      { time: 176.36, text: "Yeah, I saw sparks" },
      { time: 181.66, text: "Yeah, I saw sparks" },
      { time: 186.96, text: "And I saw sparks" },
      { time: 192.21, text: "Yeah, I saw sparks" },
      { time: 197.88, text: "Sing it out" },
      { time: 200.17, text: "La, la, la, la, oh" },
      { time: 205.39, text: "La, la, la, la, oh" },
      { time: 210.58, text: "La, la, la, la, oh" },
      { time: 215.85, text: "La, la, la, la, oh" }
    ]
  },
  {
    id: 13,
    title: "About You",
    artist: "The 1975",
    album: "Being Funny in a Foreign Language",
    duration: "5:26",
    cover: "/about-you-cover.png",
    audioUrl: "/The 1975 - About You (Official) - The1975VEVO.mp3",
    lyricColor: "#f8f9fa", // Ghost White from the bright monochromatic sky
    isSynced: true,
    lyrics: [
      { time: 44.85, text: "I know a place" },
      { time: 54.53, text: "It's somewhere I go when I need to remember your face" },
      { time: 64.16, text: "We get married in our heads" },
      { time: 74.77, text: "Something to do while we try to recall how we met" },
      { time: 84.21, text: "Do you think I have forgotten?" },
      { time: 89.22, text: "Do you think I have forgotten?" },
      { time: 94.12, text: "Do you think I have forgotten about you?" },
      { time: 104.27, text: "You and I" },
      { time: 109.12, text: "Were alive" },
      { time: 114.44, text: "With nothing to do I could lay and just look in your eyes" },
      { time: 124.81, text: "Wait and pretend" },
      { time: 134.84, text: "Hold on and hope that we'll find our way back in the end" },
      { time: 144.28, text: "Do you think I have forgotten?" },
      { time: 149.16, text: "Do you think I have forgotten?" },
      { time: 154.10, text: "Do you think I have forgotten about you?" },
      { time: 164.25, text: "Do you think I have forgotten?" },
      { time: 169.23, text: "Do you think I have forgotten?" },
      { time: 174.12, text: "Do you think I have forgotten about you?" },
      { time: 184.60, text: "There was something about you that now I can't remember" },
      { time: 189.51, text: "It's the same damn thing that made my heart surrender" },
      { time: 194.51, text: "And I'll miss you on a train" },
      { time: 196.98, text: "I'll miss you in the morning" },
      { time: 199.50, text: "I never know what to think about" },
      { time: 203.63, text: "I think about you" },
      { time: 209.23, text: "About you" },
      { time: 214.24, text: "Do you think I have forgotten about you?" },
      { time: 224.17, text: "About you" },
      { time: 229.30, text: "About you" },
      { time: 234.22, text: "Do you think I have forgotten about you?" }
    ]
  },
  {
    id: 14,
    title: "Every Breath You Take",
    artist: "The Police",
    album: "Synchronicity",
    duration: "4:13",
    cover: "/every-breath-cover.png",
    audioUrl: "/The-Police-Every-Breath-You-Take.mp3",
    lyricColor: "#ef4444", // Synchronicity Red
    isSynced: true,
    lyrics: [
      { time: 15.52, text: "Every breath you take" },
      { time: 19.37, text: "And every move you make" },
      { time: 23.59, text: "Every bond you break" },
      { time: 25.60, text: "Every step you take" },
      { time: 27.71, text: "I'll be watching you" },
      { time: 32.02, text: "Every single day" },
      { time: 35.82, text: "And every word you say" },
      { time: 39.80, text: "Every game you play" },
      { time: 41.99, text: "Every night you stay" },
      { time: 43.96, text: "I'll be watching you" },
      { time: 48.36, text: "Oh, can't you see" },
      { time: 52.44, text: "You belong to me?" },
      { time: 56.51, text: "How my poor heart aches" },
      { time: 60.47, text: "With every step you take?" },
      { time: 64.81, text: "Every move you make" },
      { time: 68.52, text: "And every vow you break" },
      { time: 72.64, text: "Every smile you fake" },
      { time: 74.75, text: "Every claim you stake" },
      { time: 76.71, text: "I'll be watching you" },
      { time: 82.85, text: "Since you've gone, I've been lost without a trace" },
      { time: 86.88, text: "I dream at night, I can only see your face" },
      { time: 90.93, text: "I look around, but it's you I can't replace" },
      { time: 95.06, text: "I feel so cold, and I long for your embrace" },
      { time: 99.15, text: "I keep crying, baby, baby please" },
      { time: 120.19, text: "(Hmm, hmm, hmm, hmm, hmm, hmm, hmm)" },
      { time: 134.12, text: "Oh, can't you see" },
      { time: 138.36, text: "You belong to me?" },
      { time: 142.47, text: "How my poor heart aches" },
      { time: 146.25, text: "With every step you take?" },
      { time: 150.66, text: "Every move you make" },
      { time: 154.30, text: "And every vow you break" },
      { time: 158.57, text: "Every smile you fake" },
      { time: 160.63, text: "Every claim you stake" },
      { time: 162.50, text: "I'll be watching you" },
      { time: 166.67, text: "Every move you make" },
      { time: 168.75, text: "Every step you take" },
      { time: 170.72, text: "I'll be watching you" },
      { time: 179.1, text: "I'll be watching you" },
      { time: 181.05, text: "(Every breath you take)" },
      { time: 183.11, text: "(Every move you make)" },
      { time: 185.17, text: "(Every bond you break)" },
      { time: 187.21, text: "(Every step you take) I'll be watching you" },
      { time: 189.26, text: "(Every single day)" },
      { time: 191.18, text: "(Every word you say)" },
      { time: 193.19, text: "(Every game you play)" },
      { time: 195.27, text: "(Every night you stay) I'll be watching you" },
      { time: 197.3, text: "(Every move you make)" },
      { time: 199.43, text: "(Every vow you break)" },
      { time: 201.41, text: "(Every smile you fake)" },
      { time: 203.31, text: "(Every claim you stake) I'll be watching you" },
      { time: 205.78, text: "(Every single day)" },
      { time: 207.60, text: "(Every word you say) whoo, hoo" },
      { time: 209.65, text: "(Every game you play)" },
      { time: 211.55, text: "(Every night you stay) I'll be watching you" },
      { time: 213.85, text: "(Every breath you take)" },
      { time: 215.65, text: "(Every move you make)" },
      { time: 217.78, text: "(Every bond you break)" },
      { time: 219.82, text: "(Every step you take) I'll be watching you" },
      { time: 221.82, text: "(Every single day)" },
      { time: 223.83, text: "(Every word you say)" },
      { time: 225.98, text: "(Every game you play)" },
      { time: 227.93, text: "(Every night you stay) I'll be watching you" },
      { time: 230.2, text: "(Every move you make)" },
      { time: 232.12, text: "(Every vow you break)" },
      { time: 234.13, text: "(Every smile you fake)" },
      { time: 236.28, text: "(Every claim you stake) I'll be watching you" },
      { time: 238.37, text: "(Every single day)" },
      { time: 240.25, text: "(Every word you say)" },
      { time: 242.39, text: "(Every game you play)" },
      { time: 244.33, text: "I'll be watching you" }
    ]
  },
  {
    id: 15,
    title: "Til Kingdom Come",
    artist: "Coldplay",
    album: "X&Y",
    duration: "4:10",
    cover: "/til-kingdom-come-cover.png",
    audioUrl: "/Til Kingdom Come - Coldplay.mp3",
    lyricColor: "#ffcc33", // Warm Amber from the X&Y blocks
    isSynced: true,
    lyrics: [
      { time: 9.36, text: "Steal my heart and hold my tongue" },
      { time: 17.50, text: "I feel my time, my time has come" },
      { time: 25.87, text: "Let me in, unlock the door" },
      { time: 35.24, text: "I never felt this way before" },
      { time: 42.25, text: "And the wheels just keep on turning" },
      { time: 46.07, text: "The drummer begins to drum" },
      { time: 50.80, text: "I don't know which way I'm going" },
      { time: 55.01, text: "I don't know which way I've come" },
      { time: 68.76, text: "Hold my head inside your hands" },
      { time: 76.90, text: "I need someone who understands" },
      { time: 85.29, text: "I need someone, someone who hears" },
      { time: 92.57, text: "For you I've waited all these years" },
      { time: 98.73, text: "For you I'd wait till kingdom come" },
      { time: 107.07, text: "Until my day, my day is done" },
      { time: 115.42, text: "And say you'll come and set me free" },
      { time: 123.96, text: "Just say you'll wait, you'll wait for me" },
      { time: 140.91, text: "In your tears and in your blood" },
      { time: 149.06, text: "In your fire and in your flood" },
      { time: 157.26, text: "I hear you laugh, I heard you sing" },
      { time: 164.62, text: "I wouldn't change a single thing" },
      { time: 169.73, text: "And the wheels just keep on turning" },
      { time: 173.77, text: "The drummers begin to drum" },
      { time: 178.02, text: "I don't know which way I'm going" },
      { time: 182.27, text: "I don't know what I've become" },
      { time: 187.61, text: "For you I'd wait till kingdom come" },
      { time: 195.80, text: "Until my days, my days are done" },
      { time: 204.33, text: "Say you'll come and set me free" },
      { time: 212.51, text: "Just say you'll wait, you'll wait for me" },
      { time: 220.91, text: "Just say you'll wait, you'll wait for me" },
      { time: 229.25, text: "Just say you'll wait, you'll wait for me" }
    ]
  },
  {
    id: 16,
    title: "You're Somebody Else",
    artist: "flora cash",
    album: "Nothing Lasts Forever (And It's Fine)",
    duration: "3:38",
    cover: "/somebody-else-cover.png",
    audioUrl: "/flora cash - You're Somebody Else (Lyric Video) - FloraCashVEVO.mp3",
    lyricColor: "#ff8fa3", // Skull Pink from the cover
    isSynced: true,
    lyrics: [
      { time: 9.47, text: "I saw the part of you" },
      { time: 11.49, text: "That only when you're older you will see too" },
      { time: 15.69, text: "You will see too" },
      { time: 18.80, text: "I held the better cards" },
      { time: 20.83, text: "But every stroke of luck has gotta bleed through" },
      { time: 24.89, text: "It's gotta bleed through" },
      { time: 28.28, text: "You held the balance of the time" },
      { time: 30.72, text: "That only blindly I could read you" },
      { time: 34.25, text: "But I could read you" },
      { time: 37.51, text: "It's like you told me" },
      { time: 39.81, text: "Go forward slowly" },
      { time: 42.19, text: "It's not a race to the end" },
      { time: 47.03, text: "Well, you look like yourself" },
      { time: 49.46, text: "But you're somebody else" },
      { time: 51.56, text: "Only it ain't on the surface" },
      { time: 56.43, text: "Well, you talk like yourself" },
      { time: 58.50, text: "No, I hear someone else though" },
      { time: 61.19, text: "Now you're making me nervous" },
      { time: 74.79, text: "You were the better part" },
      { time: 76.72, text: "Of every bit of beating heart that I had" },
      { time: 80.80, text: "Whatever I had" },
      { time: 83.99, text: "I finally sat alone" },
      { time: 86.40, text: "Pitch-black, flesh and bone" },
      { time: 89.04, text: "Couldn't believe that you were gone" },
      { time: 93.71, text: "Well, you look like yourself" },
      { time: 96.03, text: "But you're somebody else" },
      { time: 98.22, text: "Only it ain't on the surface" },
      { time: 103.01, text: "Well, you talk like yourself" },
      { time: 105.06, text: "No, I hear someone else though" },
      { time: 107.73, text: "Now you're making me nervous" },
      { time: 112.37, text: "Well, you look like yourself" },
      { time: 114.72, text: "But you're somebody else" },
      { time: 116.76, text: "Only it ain't on the surface" },
      { time: 121.66, text: "Well, you talk like yourself" },
      { time: 123.74, text: "No, I hear someone else though" },
      { time: 126.41, text: "Now you're making me nervous" },
      { time: 158.98, text: "Well, you look like yourself" },
      { time: 161.20, text: "But you're somebody else" },
      { time: 163.36, text: "Only it ain't on the surface" },
      { time: 168.29, text: "Well, you talk like yourself" },
      { time: 170.33, text: "No, I hear someone else though" },
      { time: 172.99, text: "Now you're making me nervous" },
      { time: 177.61, text: "Well, you look like yourself" },
      { time: 180.13, text: "But you're somebody else" },
      { time: 181.98, text: "Only it ain't on the surface" },
      { time: 186.92, text: "Well, you talk like yourself" },
      { time: 188.95, text: "No, I hear someone else though" },
      { time: 191.60, text: "Now you're making me nervous" },
      { time: 205.26, text: "I saw the part of you" },
      { time: 207.25, text: "That only when you're older" },
      { time: 209.09, text: "You will see too" },
      { time: 211.48, text: "You will see too" }
    ]
  },
  {
    id: 17,
    title: "Sweet",
    artist: "Cigarettes After Sex",
    album: "Cigarettes After Sex",
    duration: "4:52",
    cover: "/sweet-cover.png",
    audioUrl: "/Sweet - Cigarettes After Sex - Cigarettes After Sex.mp3",
    lyricColor: "#e0e0e0", // Smokey White from the mists
    isSynced: true,
    lyrics: [
      { time: 0.00, text: "Watching the video that you sent me" },
      { time: 9.79, text: "The one where you're showering with wet hair dripping" },
      { time: 20.15, text: "You know that I'm obsessed with your body" },
      { time: 30.15, text: "But it's the way you smile that does it for me" },
      { time: 40.33, text: "It's so sweet, knowing that you love me" },
      { time: 50.66, text: "Though we don't need to say it to each other, sweet" },
      { time: 60.39, text: "Knowing that I love you, and running my fingers through your hair" },
      { time: 70.55, text: "It's so sweet" },
      { time: 75.44, text: "Watching the video where you're lying" },
      { time: 85.39, text: "In your red lingerie ten times nightly" },
      { time: 95.29, text: "You know I think your skin's the perfect color" },
      { time: 105.43, text: "But it's always your eyes that pull me under" },
      { time: 115.23, text: "It's so sweet, knowing that you love me" },
      { time: 125.23, text: "Though we don't need to say it to each other, sweet" },
      { time: 135.21, text: "Knowing that I love you, and running my fingers through your hair" },
      { time: 144.85, text: "It's so sweet" },
      { time: 170.16, text: "And I will gladly break it, I will gladly break my heart for you" },
      { time: 180.37, text: "And I will gladly break it, I will gladly break my heart for you" },
      { time: 189.34, text: "And I will gladly break it, I will gladly break my heart for you" },
      { time: 199.68, text: "And I will gladly break it, I will gladly break my heart for you" },
      { time: 209.00, text: "It's so sweet, knowing that you love me" },
      { time: 218.66, text: "Though we don't need to say it to each other, sweet" },
      { time: 228.61, text: "Knowing that I love you, and running my fingers through your hair" },
      { time: 238.02, text: "It's so sweet" }
    ]
  },
  {
    id: 18,
    title: "The Night We Met",
    artist: "Lord Huron",
    album: "Strange Trails",
    duration: "3:28",
    cover: "/the-night-we-met-cover.png",
    audioUrl: "/Lord Huron - The Night We Met (Official Audio) - Lord Huron.mp3",
    lyricColor: "#76e5b1", // Mint Green from the title ink
    isSynced: true,
    lyrics: [
      { time: 30.72, text: "I am not the only traveler" },
      { time: 37.99, text: "Who has not repaid his debt" },
      { time: 44.21, text: "I've been searching for a trail to follow again" },
      { time: 51.44, text: "Take me back to the night we met" },
      { time: 58.69, text: "And then I can tell myself" },
      { time: 65.95, text: "What the hell I'm supposed to do" },
      { time: 73.18, text: "And then I can tell myself" },
      { time: 80.40, text: "Not to ride along with you" },
      { time: 87.67, text: "I had all and then most of you, some and now none of you" },
      { time: 94.90, text: "Take me back to the night we met" },
      { time: 102.14, text: "I don't know what I'm supposed to do, haunted by the ghost of you" },
      { time: 109.03, text: "Oh, take me back to the night we met" },
      { time: 116.58, text: "When the night was full of terrors" },
      { time: 123.87, text: "And your eyes were filled with tears" },
      { time: 131.13, text: "When you had not touched me yet" },
      { time: 137.99, text: "Oh, take me back to the night we met" },
      { time: 145.62, text: "I had all and then most of you, some and now none of you" },
      { time: 152.84, text: "Take me back to the night we met" },
      { time: 160.07, text: "I don't know what I'm supposed to do, haunted by the ghost of you" },
      { time: 167.32, text: "Take me back to the night we met" }
    ]
  },
  {
    id: 19,
    title: "Sweet Heat Lightning",
    artist: "Gregory Alan Isakov",
    album: "Appaloosa Bones",
    duration: "4:11",
    cover: "/sweet-heat-lightning-cover.png",
    audioUrl: "/Sweet Heat Lightning - Gregory Alan Isakov.mp3",
    lyricColor: "#8b7d6b", // Earthy Sepia from the cover art
    isSynced: true,
    lyrics: [
      { time: 36.78, text: "Monsters beneath your bed" },
      { time: 51.33, text: "What's real? What's in your head?" },
      { time: 65.91, text: "Moon's out, my mother's house is empty" },
      { time: 80.91, text: "Come and find me now" },
      { time: 94.87, text: "Sweet heat lightning falls" },
      { time: 109.54, text: "Blue crack of light, and that's all" },
      { time: 120.35, text: "Calling you to sing" },
      { time: 134.94, text: "Calling you to sing" },
      { time: 153.24, text: "You drive, let's see where this ends" },
      { time: 167.71, text: "Let's let the wheels wear out" },
      { time: 182.23, text: "Sweet heat lightning falls" },
      { time: 196.84, text: "Blue crack of light, and that's all" },
      { time: 207.68, text: "Calling you to sing" },
      { time: 222.21, text: "Calling you" },
      { time: 236.51, text: "Calling you to sing" },
      { time: 251.28, text: "Calling you to sing" }
    ]
  }
]


function App() {
  console.log('App component rendered');

  const [currentSong, setCurrentSong] = useState<Song>(songs[0])
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [volume, setVolume] = useState(70)
  const [isMuted, setIsMuted] = useState(false)
  const [isShuffle, setIsShuffle] = useState(false)
  const [isRepeat, setIsRepeat] = useState(false)
  const [showPlaylist, setShowPlaylist] = useState(true)
  const [activeLyricIndex, setActiveLyricIndex] = useState(-1)
  const [isHoveringLyrics, setIsHoveringLyrics] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [userName, setUserName] = useState('Sanket')
  const [isEditingName, setIsEditingName] = useState(false)
  const [chatMessage, setChatMessage] = useState('')
  const [messages, setMessages] = useState([
    { id: 1, user: 'Sanket', text: 'Yo! Check out this transition at 1:45 🔥' },
    { id: 2, user: 'Guest_248', text: 'Classic track! Synced and ready.' }
  ])
  const [isPartyMode, setIsPartyMode] = useState(false)
  const [roomKey, setRoomKey] = useState('')
  const [joinRoomKey, setJoinRoomKey] = useState('')
  const clockOffsetRef = useRef(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const lyricsContainerRef = useRef<HTMLDivElement | null>(null)
  const chatRef = useRef<HTMLDivElement | null>(null)
  const lastSongIdRef = useRef<number | null>(null)
  const currentTimeRef = useRef(0)

  // High-performance refs for socket listeners to avoid stale closures
  const currentSongIdRef = useRef(currentSong.id)
  const isPlayingRef = useRef(isPlaying)
  const roomKeyRef = useRef(roomKey)
  const isPartyModeRef = useRef(isPartyMode)

  useEffect(() => { currentSongIdRef.current = currentSong.id }, [currentSong.id])
  useEffect(() => { isPlayingRef.current = isPlaying }, [isPlaying])
  useEffect(() => { roomKeyRef.current = roomKey }, [roomKey])
  useEffect(() => { isPartyModeRef.current = isPartyMode }, [isPartyMode])

  // Handle URL Room Auto-Join
  const hasAutoJoined = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomFromUrl = params.get('room');
    if (roomFromUrl && !hasAutoJoined.current) {
      setJoinRoomKey(roomFromUrl);

      const attemptJoin = () => {
        if (socket.connected) {
          setRoomKey(roomFromUrl.toUpperCase());
          setIsPartyMode(true);
          socket.emit('join_room', roomFromUrl.toUpperCase());
          hasAutoJoined.current = true;
          console.log('🚀 Auto-Joined Transmission:', roomFromUrl);
        } else {
          setTimeout(attemptJoin, 500);
        }
      };
      attemptJoin();
    }
  }, []);

  // Socket Connection & Listeners (Bulletproof Architecture)
  useEffect(() => {
    socket.connect();

    // 1. Universal Atomic Sync (NTP Calibration)
    const calibrate = () => {
      if (socket.connected) {
        socket.emit('ping_clock', { clientTimeSent: Date.now() });
      }
    };

    socket.on('connect', () => {
      console.log('📡 Terminal Linked to Transmission Frequency');
      calibrate();
    });

    socket.on('pong_clock', (data) => {
      const travelTime = (Date.now() - (data.clientTimeSent || Date.now())) / 2;
      const offset = (data.serverTime - travelTime) - Date.now();
      clockOffsetRef.current = offset;
    });

    // 2. Chat Persistence
    socket.on('receive_message', (data) => {
      setMessages(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data]);
    });

    // 3. Ultra-Precision Playback Sync
    socket.on('playback_updated', (data) => {
      const isNewSong = data.songId !== currentSongIdRef.current;
      if (isNewSong) {
        const newSong = songs.find(s => s.id === data.songId);
        if (newSong) setCurrentSong(newSong);
      }

      const audio = audioRef.current;
      if (audio) {
        // ATOMIC MATH: Calculate exact server-now to find true packet age
        const serverNow = Date.now() + clockOffsetRef.current;
        const packetAge = (serverNow - (data.sentAt || serverNow)) / 1000;
        const adjustedTargetTime = data.currentTime + (data.isPlaying ? packetAge : 0);

        // Sync Threshold: 100ms for stable deployment
        const diff = Math.abs(audio.currentTime - adjustedTargetTime);
        if (isNewSong || diff > 0.1) {
          audio.currentTime = adjustedTargetTime;
          setCurrentTime(adjustedTargetTime);
          console.log(`🎯 Synced (Drift: ${diff.toFixed(3)}s)`);
        }

        if (data.isPlaying && audio.paused) audio.play().catch(console.warn);
        else if (!data.isPlaying && !audio.paused) audio.pause();
      }
      setIsPlaying(data.isPlaying);
    });

    socket.on('room_state', (data) => {
      const targetSong = songs.find(s => s.id === data.songId);
      if (targetSong) {
        setCurrentSong(targetSong);
        const serverNow = Date.now() + clockOffsetRef.current;
        const packetAge = (serverNow - (data.sentAt || serverNow)) / 1000;
        const adjustedTime = data.currentTime + (data.isPlaying ? packetAge : 0);

        setCurrentTime(adjustedTime);
        setIsPlaying(data.isPlaying);

        if (audioRef.current) {
          audioRef.current.currentTime = adjustedTime;
          if (data.isPlaying) audioRef.current.play().catch(console.warn);
        }
      }
    });

    // 4. Persistence Pulses (Handle Render Sleep & Jitter)
    const calibrationInterval = setInterval(calibrate, 30000); // Recalibrate clock every 30s
    const keepAlive = setInterval(() => socket.emit('heartbeat'), 45000); // Prevent Render spin-down

    return () => {
      socket.off('connect');
      socket.off('pong_clock');
      socket.off('receive_message');
      socket.off('playback_updated');
      socket.off('room_state');
      clearInterval(calibrationInterval);
      clearInterval(keepAlive);
      socket.disconnect();
    };
  }, []); // TRAP: Dependency array MUST be empty to prevent reconnection loops

  // Remove mock duration, use real audio duration
  const [duration, setDuration] = useState(0)

  // Targetted High-Performance Update Loop
  useEffect(() => {
    let animationFrameId: number;
    let lastLyricUpdateIndex = -1;

    const tick = () => {
      const audio = audioRef.current;
      if (audio && isPlaying) {
        const time = audio.currentTime;
        currentTimeRef.current = time;

        // 1. Efficient Lyrics Detection (No parent re-render)
        setCurrentTime(time);
        const lyrics = currentSong.lyrics;
        if (lyrics) {
          const newIndex = lyrics.findIndex((line, i) => {
            const nextLine = lyrics[i + 1];
            return time >= line.time && (!nextLine || time < nextLine.time);
          });

          if (newIndex !== -1 && newIndex !== lastLyricUpdateIndex) {
            lastLyricUpdateIndex = newIndex;
            setActiveLyricIndex(newIndex); // Only re-renders lyrics component
          }
        }

        animationFrameId = requestAnimationFrame(tick);
      }
    };

    if (isPlaying) {
      animationFrameId = requestAnimationFrame(tick);
    }

    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, currentSong.id]);

  // Consistently handle audio source changes and playback status
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const desiredSrc = currentSong.audioUrl || defaultAudio;

    // Fixed: Only sync source when the song identity actually changes.
    // This prevents the universal "restart on pause" bug for all current and future songs.
    if (lastSongIdRef.current !== currentSong.id) {
      audio.src = desiredSrc;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
      lastSongIdRef.current = currentSong.id;
    }

    // Handle Play/Pause status
    if (isPlaying) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(err => {
          console.warn('Playback failed:', err);
          setIsPlaying(false);
        });
      }
    } else {
      audio.pause();
    }
  }, [currentSong, isPlaying]);

  // Volume/mute logic
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume / 100;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  // Removed the global currentTime-dependent lyric sync to stop the re-render storm.
  // Lyrics logic is now handled in the high-performance 'tick' loop above.

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  // Smooth scroll logic: only scroll if the user is NOT actively surfing (hovering) the lyrics
  useEffect(() => {
    if (activeLyricIndex !== -1 && !isHoveringLyrics && lyricsContainerRef.current) {
      const container = lyricsContainerRef.current;
      const lyricsElements = container.querySelectorAll('.lyrics-line');
      const activeElement = lyricsElements[activeLyricIndex] as HTMLElement;

      if (activeElement) {
        const containerHeight = container.offsetHeight;
        const elementOffsetTop = activeElement.offsetTop;
        const elementHeight = activeElement.offsetHeight;

        // Calculate the position to center the active element within the container
        const targetScrollTop = elementOffsetTop - (containerHeight / 2) + (elementHeight / 2);

        container.scrollTo({
          top: targetScrollTop,
          behavior: 'auto' // Instant snap to eliminate 'roll' lag
        });
      }
    }
  }, [activeLyricIndex, isHoveringLyrics]);

  const syncWithRoom = (overrides = {}) => {
    if (isPartyModeRef.current && roomKeyRef.current) {
      const audio = audioRef.current;
      const state = {
        roomKey: roomKeyRef.current,
        songId: currentSongIdRef.current,
        currentTime: audio ? audio.currentTime : currentTime,
        isPlaying: isPlayingRef.current,
        sentAt: Date.now() + clockOffsetRef.current, // BROADCAST IN GLOBAL SERVER TIME
        ...overrides
      };
      socket.emit('sync_playback', state);
    }
  };

  // Periodic heartbeat to keep everyone in sync (Increased Frequency)
  useEffect(() => {
    const interval = setInterval(() => {
      if (isPartyModeRef.current && isPlayingRef.current) {
        syncWithRoom();
      }
    }, 2000); // Pulse every 2 seconds

    return () => clearInterval(interval);
  }, []);

  // Seek logic
  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    setCurrentTime(value);
    currentTimeRef.current = value;
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = value;
    }
    syncWithRoom({ currentTime: value });
  };

  const formatTime = (seconds: number) => {
    const totalSeconds = Math.floor(seconds);
    const mins = Math.floor(totalSeconds / 60)
    const secs = totalSeconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handlePlayPause = () => {
    const newPlaying = !isPlaying;
    setIsPlaying(newPlaying)
    syncWithRoom({ isPlaying: newPlaying });
  }

  const handlePrevious = () => {
    if (currentTime > 3) {
      if (audioRef.current) audioRef.current.currentTime = 0;
      setCurrentTime(0);
      syncWithRoom({ currentTime: 0 });
      return;
    }
    const currentIndex = songs.findIndex(s => s.id === currentSong.id)
    const previousIndex = currentIndex === 0 ? songs.length - 1 : currentIndex - 1
    const nextSong = songs[previousIndex];
    setCurrentSong(nextSong)
    setCurrentTime(0)
    setIsPlaying(true)
    syncWithRoom({ songId: nextSong.id, currentTime: 0, isPlaying: true });
  }

  const handleNext = () => {
    let nextSong;
    if (isShuffle) {
      const otherSongs = songs.filter(s => s.id !== currentSong.id);
      nextSong = otherSongs[Math.floor(Math.random() * otherSongs.length)] || songs[0];
    } else {
      const currentIndex = songs.findIndex(s => s.id === currentSong.id)
      const nextIndex = currentIndex === songs.length - 1 ? 0 : currentIndex + 1
      nextSong = songs[nextIndex];
    }
    setCurrentSong(nextSong)
    setCurrentTime(0)
    setIsPlaying(true)
    syncWithRoom({ songId: nextSong.id, currentTime: 0, isPlaying: true });
  }

  const handleSongSelect = (song: Song) => {
    setCurrentSong(song)
    setCurrentTime(0)
    setIsPlaying(true)
    syncWithRoom({ songId: song.id, currentTime: 0, isPlaying: true });
  }

  // Remove duplicate handleProgressChange

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(Number(e.target.value))
    setIsMuted(Number(e.target.value) === 0)
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
  }

  const filteredSongs = songs.filter(s =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.artist.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatMessage.trim()) return
    const msg = { id: Date.now(), user: userName, text: chatMessage, roomKey };

    if (isPartyMode) {
      socket.emit('send_message', msg);
    } else {
      setMessages([...messages, msg])
    }
    setChatMessage('')
  }

  const createRoom = () => {
    const key = Math.random().toString(36).substring(2, 8).toUpperCase()
    setRoomKey(key)
    setIsPartyMode(true)
    socket.emit('join_room', key)
  }

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault()
    if (!joinRoomKey.trim()) return
    setRoomKey(joinRoomKey.toUpperCase())
    setIsPartyMode(true)
    socket.emit('join_room', joinRoomKey.toUpperCase())
    setMessages([]) // Clear local messages when joining a live session
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#030304] relative">
      <div className="player-shell">
        {/* Left Column: Player & Lyrics */}
        <div className="main-content">
          {/* Player Card */}
          <div className="card flex gap-8">
            <div>
              <div className="art" style={{ width: 200, height: 200 }}>
                {currentSong.cover === defaultCover ? (
                  <div className="art-placeholder" style={{ borderRadius: 12 }}>
                    <div className="inner-square" />
                    <div className="shine" />
                  </div>
                ) : (
                  <img src={currentSong.cover} alt={currentSong.album} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 12 }} />
                )}
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div className="track-info">
                <h1>{currentSong.title}</h1>
                <p>{currentSong.artist} · {currentSong.album}</p>
              </div>

              <div style={{ height: 18 }} />

              <div className="progress-wrap">
                <span style={{ width: 44, textAlign: 'right', color: 'var(--muted)', fontSize: '11px' }}>{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step="0.01"
                  value={currentTime}
                  onChange={handleProgressChange}
                />
                <span style={{ width: 44, color: 'var(--muted)', fontSize: '11px' }}>{formatTime(duration)}</span>
              </div>

              <div style={{ height: 18 }} />

              <div className="center-controls">
                <div className="controls">
                  <button
                    onClick={() => setIsShuffle(!isShuffle)}
                    title="Shuffle"
                    className={`control-btn ${isShuffle ? 'active' : ''}`}
                  >
                    <Shuffle size={18} />
                  </button>
                  <button onClick={handlePrevious} title="Prev" className="control-btn"><SkipBack size={22} /></button>
                  <button onClick={handlePlayPause} title={isPlaying ? 'Pause' : 'Play'} className="big-play">
                    {isPlaying ? <Pause size={28} /> : <Play size={28} />}
                  </button>
                  <button onClick={handleNext} title="Next" className="control-btn"><SkipForward size={22} /></button>
                  <button
                    onClick={() => setIsRepeat(!isRepeat)}
                    title="Repeat Current"
                    className={`control-btn ${isRepeat ? 'active' : ''}`}
                  >
                    <Repeat size={18} />
                  </button>
                </div>
                <div className="volume-row">
                  <button onClick={toggleMute} className="text-white/60 hover:text-white">{isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                  />
                </div>
              </div>

              <div style={{ height: 14 }} />

              <div className="flex items-center gap-4">
                <button onClick={() => setShowPlaylist(s => !s)} className="text-[10px] uppercase tracking-widest font-bold opacity-40 hover:opacity-100 transition-opacity">
                  {showPlaylist ? 'Hide' : 'Show'} Library
                </button>
                <div style={{ color: 'var(--muted)', fontSize: 11, fontWeight: 600 }}>{songs.length} TRACKS</div>
              </div>
            </div>
          </div>

          {/* Lyrics Card */}
          <div className="card mt-4 flex flex-col">
            <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-4">
              <span className="text-[10px] font-bold tracking-[0.2em] text-white/40 uppercase">Vocal Sync Interface</span>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-red-500'} animate-pulse`} />
                <span className="text-[10px] text-white/40 font-mono">LATENCY: 12ms</span>
              </div>
            </div>
            {currentSong.lyrics ? (
              <div
                className="lyrics-container h-[140px]"
                ref={lyricsContainerRef}
                onMouseEnter={() => setIsHoveringLyrics(true)}
                onMouseLeave={() => setIsHoveringLyrics(false)}
              >
                {currentSong.isSynced === false && (
                  <div className="not-synced-note">TIMING DATA NOT SYNCED</div>
                )}
                {currentSong.lyrics.map((line, index) => {
                  const isActive = index === activeLyricIndex;

                  return (
                    <span
                      key={index}
                      className={`lyrics-line ${isActive ? 'active' : ''}`}
                      style={isActive && currentSong.lyricColor ? { color: currentSong.lyricColor, textShadow: `0 0 30px ${currentSong.lyricColor}80` } : {}}
                      onClick={() => {
                        if (audioRef.current) {
                          audioRef.current.currentTime = line.time;
                          setCurrentTime(line.time);
                          setIsPlaying(true);
                        }
                      }}
                    >
                      {line.text}
                    </span>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center h-[200px] opacity-20 italic text-sm">
                No signal detected for lyric stream...
              </div>
            )}
          </div>

          {/* Party Manager (Moved to Left) */}
          <div className="card mt-4 !p-3.5">
            {!isPartyMode ? (
              <div className="flex flex-col gap-3">
                <button
                  onClick={createRoom}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all font-bold text-sm"
                >
                  <Users size={16} /> Create Listening Party
                </button>

                <div className="relative flex gap-2">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      placeholder="ENTER ROOM KEY..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold tracking-widest outline-none focus:border-white/20 transition-all"
                      value={joinRoomKey}
                      onChange={(e) => setJoinRoomKey(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={handleJoinRoom}
                    className="px-6 bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl transition-all font-bold text-xs uppercase tracking-widest"
                  >
                    Join
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] text-white/40 font-bold uppercase tracking-wider">
                  <span>Party Room Active</span>
                  <span className="text-green-500">Online</span>
                </div>
                <div className="bg-white/5 p-3 rounded-lg border border-white/10 flex items-center justify-between">
                  <span className="font-mono text-base font-bold tracking-widest">{roomKey}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        syncWithRoom();
                        // Visual feedback for resync
                        const btn = document.getElementById('resync-btn');
                        if (btn) {
                          const originalText = btn.innerText;
                          btn.innerText = 'SYNCED!';
                          btn.style.color = '#4ade80';
                          setTimeout(() => {
                            btn.innerText = originalText;
                            btn.style.color = '';
                          }, 1500);
                        }
                      }}
                      id="resync-btn"
                      className="text-[9px] bg-white/10 px-2 py-1 rounded hover:bg-white/20 uppercase font-bold text-white/60 transition-all"
                    >
                      Resync Party
                    </button>
                    <button
                      onClick={() => {
                        const link = window.location.protocol + '//' + window.location.host + '/?room=' + roomKey;
                        navigator.clipboard.writeText(link);
                        const btn = document.getElementById('link-btn');
                        if (btn) {
                          const originalText = btn.innerText;
                          btn.innerText = 'LINK COPIED!';
                          btn.style.color = '#4ade80';
                          setTimeout(() => {
                            btn.innerText = originalText;
                            btn.style.color = '';
                          }, 1500);
                        }
                      }}
                      id="link-btn"
                      className="text-[9px] bg-white/10 px-2 py-1 rounded hover:bg-white/20 uppercase font-bold text-white/60 transition-all"
                    >
                      Copy Link
                    </button>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(roomKey);
                        const btn = document.getElementById('copy-btn');
                        if (btn) {
                          const originalText = btn.innerText;
                          btn.innerText = 'CODE COPIED!';
                          btn.style.color = '#4ade80';
                          setTimeout(() => {
                            btn.innerText = originalText;
                            btn.style.color = '';
                          }, 1500);
                        }
                      }}
                      id="copy-btn"
                      className="text-[9px] bg-white/10 px-2 py-1 rounded hover:bg-white/20 uppercase font-bold text-white/60 transition-all"
                    >
                      Copy Code
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Playlist & Wide Party Chat */}
        <div className="side-content">

          {/* Search & Library */}
          <div className={`playlist-container card !p-3.5 transition-all duration-500 ${!showPlaylist ? 'opacity-0 h-0 !p-0 pointer-events-none overflow-hidden' : ''}`}>
            <div className="search-container">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[9px] font-bold tracking-widest text-white/30 uppercase">Your Library</span>
                <div className="flex items-center gap-2">
                  <div className="w-1 h-1 rounded-full bg-white/20" />
                  <span className="text-[10px] text-white/20">{songs.length} Tracks</span>
                </div>
              </div>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20" />
                <input
                  type="text"
                  placeholder="Search in your library..."
                  className="search-input !pl-9 !text-xs !py-2"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="playlist">
              {filteredSongs.map(s => (
                <div
                  key={s.id}
                  onClick={() => handleSongSelect(s)}
                  className={`playlist-item !flex !flex-col !items-center !gap-2 ${currentSong.id === s.id ? 'active' : ''}`}
                >
                  <div className="relative w-20 h-20 flex-shrink-0">
                    <img src={s.cover} alt={s.title} className="w-full h-full rounded-lg object-cover" />
                    {currentSong.id === s.id && isPlaying && (
                      <div className="absolute inset-0 bg-black/40 rounded-lg flex items-center justify-center">
                        <div className="flex gap-1 items-end h-3">
                          <div className="w-1 bg-white animate-bounce" style={{ animationDuration: '0.5s' }} />
                          <div className="w-1 bg-white animate-bounce" style={{ animationDuration: '0.8s' }} />
                          <div className="w-1 bg-white animate-bounce" style={{ animationDuration: '0.6s' }} />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="w-full text-center pt-2">
                    <div className="side-title truncate !text-[11px] !mb-1 !font-extrabold text-white">{s.title}</div>
                    <div className="side-artist opacity-50 !text-[10px] truncate">{s.artist}</div>
                  </div>
                </div>
              ))}
              {filteredSongs.length === 0 && (
                <div className="text-center py-4 opacity-20 text-[10px]">No matches...</div>
              )}
            </div>
          </div>

          {/* Live Chat Interface */}
          <div className="chat-container card !p-0">
            <div className="chat-header flex items-center gap-2">
              <MessageSquare size={14} />
              <span>LIVE TRANSMISSION</span>
            </div>
            <div className="chat-messages" ref={chatRef}>
              {messages.map(m => {
                const isMe = m.user === userName || m.user === 'Sanket'; // Support legacy/session names
                return (
                  <div key={m.id} className="flex flex-col gap-0.5">
                    {isMe ? (
                      isEditingName ? (
                        <input
                          autoFocus
                          className="bg-white/5 border border-white/10 text-[10px] text-white/80 uppercase px-1 outline-none rounded w-fit mb-1"
                          value={userName}
                          onBlur={() => setIsEditingName(false)}
                          onKeyDown={(e) => e.key === 'Enter' && setIsEditingName(false)}
                          onChange={(e) => setUserName(e.target.value)}
                        />
                      ) : (
                        <span
                          onClick={() => setIsEditingName(true)}
                          className="text-[10px] font-bold text-white/50 uppercase cursor-pointer hover:text-white/80 transition-colors"
                        >
                          {userName}
                        </span>
                      )
                    ) : (
                      <span className="text-[10px] font-bold text-white/30 uppercase">{m.user}</span>
                    )}
                    <p className="text-xs text-white/80 leading-snug">{m.text}</p>
                  </div>
                );
              })}
            </div>
            <form onSubmit={handleSendMessage} className="chat-input-container">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Broadcast message..."
                  className="chat-input"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                />
                <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-white/20 hover:text-white/60">
                  <Send size={12} />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Audio Element */}
        <audio
          ref={audioRef}
          src={currentSong.audioUrl || defaultAudio}
          controls={false}
          onTimeUpdate={(e) => {
            // Backup update in case RAF is throttled by browser
            const time = (e.target as HTMLAudioElement).currentTime;
            currentTimeRef.current = time;
            if (!isPlaying) setCurrentTime(time);
          }}
          onError={e => console.error('Audio failed to load:', (e.target as HTMLAudioElement).src)}
          onLoadedMetadata={e => setDuration((e.target as HTMLAudioElement).duration || 0)}
          onEnded={() => {
            if (isRepeat) {
              if (audioRef.current) {
                audioRef.current.currentTime = 0;
                audioRef.current.play().catch(console.error);
              }
            } else {
              handleNext();
            }
          }}
          style={{ display: 'none' }}
        />

        {/* Background Orbs */}
        <div className="pointer-events-none fixed inset-0 z-0">
          <div className="absolute w-[380px] h-[380px] bg-gradient-to-br from-cyan-400/18 to-purple-400/14 rounded-full blur-3xl bottom-[-120px] right-[-120px]" />
        </div>
      </div>
    </div>
  )
}

export default App
