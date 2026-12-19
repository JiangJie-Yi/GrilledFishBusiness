import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { clampVolume, DEFAULT_VOLUME, songAt, songName, songsOf, stepSong } from '@/game/world/playlist'

// (item 1682, the owner's 「hover的這個介面需要有條棒UI可以調整音量大小及選歌，歌曲我等等會放。」)
feature('音箱的歌單與音量', () => {
  scenario('放進 public/music 的歌照檔名排，不是歌的檔不算', ({ given, then }) => {
    given('資料夾裡有幾首歌、一張圖、一份清單', (w) => { w.files = ['10 夜市.mp3', '02 居酒屋.m4a', 'cover.jpg', 'list.json', 'LateNightTavern.mp3', '.DS_Store'] })
    then('只剩歌，02 排在 10 前面', (w) => { expect(songsOf(w.files)).toEqual(['02 居酒屋.m4a', '10 夜市.mp3', 'LateNightTavern.mp3']) })
  })
  scenario('歌名不顯示副檔名與排序用的編號', ({ then, and }) => {
    then('「02 居酒屋.m4a」顯示「居酒屋」', () => { expect(songName('02 居酒屋.m4a')).toBe('居酒屋') })
    and('「01-Late_Night.mp3」顯示「Late Night」', () => { expect(songName('01-Late_Night.mp3')).toBe('Late Night') })
    and('只有編號的「03.mp3」還是顯示「03」', () => { expect(songName('03.mp3')).toBe('03') })
  })
  scenario('下一首、上一首到頭會繞回來', ({ then, and }) => {
    then('三首裡最後一首的下一首是第一首', () => { expect(stepSong(2, 3, 1)).toBe(0) })
    and('第一首的上一首是最後一首', () => { expect(stepSong(0, 3, -1)).toBe(2) })
    and('沒有歌時沒有下一首', () => { expect(stepSong(0, 0, 1)).toBe(-1) })
  })
  scenario('記得上次聽的那首；那首被拿走了就從第一首放', ({ given, then, and }) => {
    given('兩首歌', (w) => { w.list = ['a.mp3', 'b.mp3'] })
    then('上次聽 b，這次還是 b', (w) => { expect(songAt(w.list, 'b.mp3')).toBe(1) })
    and('上次聽的已經不在，從第一首', (w) => { expect(songAt(w.list, 'gone.mp3')).toBe(0) })
    and('一首都沒有，不放', () => { expect(songAt([], 'a.mp3')).toBe(-1) })
  })
  scenario('音量夾在 0～1 之間', ({ then, and }) => {
    then('超過的變 1、負的變 0', () => { expect(clampVolume(1.4)).toBe(1); expect(clampVolume(-0.2)).toBe(0) })
    and('存壞了（不是數字）回到原本的 0.35', () => { expect(clampVolume(Number.NaN)).toBe(DEFAULT_VOLUME); expect(DEFAULT_VOLUME).toBe(0.35) })
  })
})
