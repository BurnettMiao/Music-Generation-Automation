import { Client } from '@gradio/client';
import { mkdir, copyFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';

const client = await Client.connect('http://127.0.0.1:7860/');

console.log('ACE-Step 連線成功');

// ***** Music Caption *****
const musicCaption = `
請輸入提示詞
`.trim();

// ***** 儲存資料夾 *****
const outputDir = './output';

// ***** ACE-Step API 生成參數 *****
const params = {
  // ========================================
  // 音樂基本設定
  // ========================================

  param_0: musicCaption,
  param_1: '[Instrumental]',

  param_2: null, // BPM Auto
  param_3: '', // Key Auto
  param_4: '', // Time Signature Auto
  param_5: 'unknown', // Vocal Language Auto

  param_8: true, // Random Seed
  param_9: '-1', // Seed

  param_10: null, // Reference Audio
  param_11: 210, // Duration：3 分 30 秒
  param_12: 2, // Batch Size
  param_13: null, // Source Audio
  param_14: '', // LM Codes Hints

  // ========================================
  // DiT Diffusion
  // ========================================

  param_6: 8, // Inference Steps
  param_7: 7, // Guidance Scale

  param_22: false, // Use ADG
  param_23: 0, // CFG Interval Start
  param_24: 1, // CFG Interval End
  param_25: 3, // Shift
  param_26: 'ode', // Inference Method
  param_27: 'euler', // Sampler Mode
  param_28: 0, // Velocity Norm Threshold
  param_29: 0, // Velocity EMA Factor

  param_35: '', // Custom Timesteps

  // ========================================
  // Audio Output
  // ========================================

  param_36: 'mp3', // Audio Format
  param_37: '128k', // MP3 Bitrate
  param_38: 48000, // MP3 Sample Rate

  // ========================================
  // LM Generation
  // ========================================

  param_39: 0.85, // LM Temperature
  param_40: false, // Think
  param_41: 2, // LM CFG Scale
  param_42: 0, // LM Top-K
  param_43: 0.9, // LM Top-P
  param_44: 'NO USER INPUT',

  param_45: true, // CoT Metadata
  param_46: false, // Caption Rewrite
  param_47: true, // CoT Language Detection
  param_49: false, // Constrained Decoding Debug
  param_50: true, // ParallelThinking

  // ========================================
  // 自動評分及歌詞
  // ========================================

  param_51: false, // Auto Score
  param_52: false, // Auto LRC
  param_53: 0.5, // Quality Score Sensitivity

  param_55: null, // Track Name

  // ========================================
  // Audio Post-processing
  // ========================================

  param_57: true, // Enable Normalization
  param_58: -1, // Target Peak
  param_59: 0, // Fade In
  param_60: 0, // Fade Out
  param_61: 0, // Latent Shift
  param_62: 1, // Latent Rescale

  param_68: '', // Source Caption
  param_69: '', // Source Lyrics

  // ========================================
  // Automation
  // ========================================

  param_73: false, // AutoGen
};

// ***** BPM上限與下限設定與隨機bpm *****
const minBpm = 72;
const maxBpm = 84;

function getRandomBpm() {
  return Math.floor(Math.random() * (maxBpm - minBpm + 1) + minBpm);
}

// ***** 音樂生成函式 *****
async function generateMusic() {
  const bpm = getRandomBpm();

  console.log(`本次生成 BPM：${bpm}`);

  try {
    console.log('開始生成音樂...');
    console.time('生成耗時');

    const result = await client.predict('/generation_wrapper', {
      ...params,
      param_2: bpm,
    });

    // 取得 API 回傳結果
    const status = result.data[10];
    const files = result.data[8];
    const details = result.data[9];
    const seed = result.data[11];

    console.log('生成狀態：', status);

    // 確認生成狀態
    if (status !== 'Generation Complete') {
      throw new Error(`生成狀態異常：${status}`);
    }

    // 確認檔案是否存在
    if (!Array.isArray(files) || files.length === 0) {
      throw new Error('沒有取得生成檔案');
    }

    // 儲存 MP3 與 JSON
    await saveGeneratedFiles(files);

    // 計算實際歌曲數量
    const mp3Files = files.filter((file) => file.orig_name?.endsWith('.mp3'));

    console.log(`成功生成 ${mp3Files.length} 首歌曲`);
    console.log(`成功儲存 ${files.length} 個檔案`);

    console.log('\nGeneration Details：');
    console.log(details);

    console.log('\nSeed：');
    console.log(seed);
  } catch (error) {
    console.error('音樂生成失敗：', error);
    throw error;
  } finally {
    console.timeEnd('生成耗時');
  }
}

// ***** 檔案儲存函式 *****
async function saveGeneratedFiles(files) {
  await mkdir(outputDir, {
    recursive: true,
  });

  for (const file of files) {
    const filename = path.basename(file.orig_name || file.path);

    const destination = path.join(outputDir, filename);

    await copyFile(file.path, destination, constants.COPYFILE_EXCL);

    console.log(`已儲存：${filename}`);
  }
}

// ***** 設定生成批次數量 *****
const totalBatches = 5;

try {
  for (let i = 0; i < totalBatches; i++) {
    console.log(`\n========== 第 ${i + 1}/${totalBatches} 批 ==========`);

    await generateMusic();
  }

  console.log('\n所有音樂生成完畢！');

  process.exit(0);
} catch (error) {
  console.error('自動生成任務失敗：', error);

  process.exit(1);
}
