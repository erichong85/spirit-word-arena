import React, { useMemo, useRef, useState } from 'react';
import type { GradeLevel, WordList } from '../data/types';
import { listHasAllPictures } from '../data/wordLists';
import { audioEngine } from '../engine/audioEngine';
import {
  exportWordListsJson,
  parseBulkWordText,
  parseImportedWordListsJson,
} from '../engine/storage';
import {
  IconBack,
  IconCheck,
  IconCopy,
  IconDownload,
  IconLock,
  IconTrash,
  IconUpload,
  IconVolumeOn,
} from '../components/Icons';

interface WordListsScreenProps {
  wordLists: WordList[];
  customLists: WordList[];
  onSaveCustomList: (list: WordList) => void;
  onDeleteCustomList: (id: string) => void;
  onImportLists: (lists: WordList[]) => void;
  onBack: () => void;
}

const GRADES: GradeLevel[] = ['小学', '初中', '高中', '其他'];

function wordsToBulkText(list: WordList): string {
  return list.words.map((w) => `${w.en}\t${w.zh}`).join('\n');
}

export const WordListsScreen: React.FC<WordListsScreenProps> = ({
  wordLists,
  customLists,
  onSaveCustomList,
  onDeleteCustomList,
  onImportLists,
  onBack,
}) => {
  const [filter, setFilter] = useState<'全部' | GradeLevel | '我的'>('全部');
  const [selectedId, setSelectedId] = useState<string>(wordLists[0]?.id ?? '');
  const [isCreating, setIsCreating] = useState(false);

  const selectedList = wordLists.find((l) => l.id === selectedId) ?? wordLists[0];

  const [editName, setEditName] = useState(selectedList?.name ?? '');
  const [editGrade, setEditGrade] = useState<GradeLevel>(
    selectedList?.grade ?? '小学',
  );
  const [editUnit, setEditUnit] = useState(selectedList?.unit ?? '自定义词表');
  const [bulkText, setBulkText] = useState(
    selectedList ? wordsToBulkText(selectedList) : '',
  );
  const [toast, setToast] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const selectList = (list: WordList) => {
    audioEngine.playClick();
    setIsCreating(false);
    setSelectedId(list.id);
    setEditName(list.name);
    setEditGrade(list.grade);
    setEditUnit(list.unit);
    setBulkText(wordsToBulkText(list));
  };

  const handleStartNew = () => {
    audioEngine.playClick();
    setIsCreating(true);
    setSelectedId('');
    setEditName('我的新词表');
    setEditGrade('小学');
    setEditUnit('自定义单元');
    setBulkText('apple\t苹果\nbanana\t香蕉\nbrave\t勇敢的\nvictory\t胜利');
  };

  const handleCloneBuiltin = () => {
    if (!selectedList) return;
    audioEngine.playClick();
    const cloned: WordList = {
      ...selectedList,
      id: `custom-${Date.now()}`,
      name: `${selectedList.name}（副本）`,
      builtin: false,
      words: selectedList.words.map((w) => ({ ...w })),
    };
    onSaveCustomList(cloned);
    setFilter('全部');
    selectList(cloned);
    showToast('已复制为自定义词表，现在可以自由修改');
  };

  const parsedWords = useMemo(() => {
    const existingPicMap = new Map<string, string>();
    selectedList?.words.forEach((w) => {
      if (w.pic) existingPicMap.set(w.en.toLowerCase(), w.pic);
    });
    return parseBulkWordText(bulkText).map((w) => ({
      ...w,
      pic: existingPicMap.get(w.en.toLowerCase()),
    }));
  }, [bulkText, selectedList]);

  const isReadOnly = !isCreating && Boolean(selectedList?.builtin);

  const handleSave = () => {
    if (!editName.trim()) {
      showToast('请输入词表名称');
      return;
    }
    if (parsedWords.length < 4) {
      showToast('至少需要 4 个有效单词才能开战');
      return;
    }
    audioEngine.playClick();
    const saved: WordList = {
      id: isCreating ? `custom-${Date.now()}` : selectedList.id,
      name: editName.trim(),
      grade: editGrade,
      unit: editUnit.trim() || '自定义词表',
      builtin: false,
      words: parsedWords,
    };
    onSaveCustomList(saved);
    setIsCreating(false);
    setSelectedId(saved.id);
    showToast(`已保存「${saved.name}」（${saved.words.length} 词）`);
  };

  const handleDelete = () => {
    if (!selectedList || selectedList.builtin) return;
    audioEngine.playClick();
    onDeleteCustomList(selectedList.id);
    const fallback = wordLists.find((l) => l.id !== selectedList.id);
    if (fallback) selectList(fallback);
    showToast('已删除自定义词表');
  };

  const handleExportAll = () => {
    audioEngine.playClick();
    const targetLists = customLists.length > 0 ? customLists : wordLists;
    const json = exportWordListsJson(targetLists);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spirit-word-arena-lists.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`已导出 ${targetLists.length} 份词表 JSON`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedWordListsJson(text);
      onImportLists(imported);
      selectList(imported[0]);
      showToast(`成功导入 ${imported.length} 份词表`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '导入失败');
    } finally {
      e.target.value = '';
    }
  };

  const filteredLists = wordLists.filter((l) => {
    if (filter === '全部') return true;
    if (filter === '我的') return !l.builtin;
    return l.grade === filter;
  });

  return (
    <div className="page-screen">
      <div className="page-topbar">
        <div className="page-title-group">
          <span className="page-step-badge">WORD LISTS</span>
          <h2 className="page-title">词表管理</h2>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn-primary"
            style={{ padding: '10px 22px', fontSize: 18 }}
            onClick={handleStartNew}
          >
            <span>+ 新建词表</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '10px 18px', fontSize: 17 }}
            onClick={handleExportAll}
          >
            <IconDownload size={17} />
            <span>导出 JSON</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '10px 18px', fontSize: 17 }}
            onClick={() => fileInputRef.current?.click()}
          >
            <IconUpload size={17} />
            <span>导入 JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
        </div>
      </div>

      <div className="lists-layout">
        <div className="glass-panel lists-sidebar">
          <div className="filter-row" style={{ marginBottom: 12 }}>
            {(['全部', '小学', '初中', '高中', '我的'] as const).map((g) => (
              <button
                key={g}
                type="button"
                className={`chip-btn ${filter === g ? 'active' : ''}`}
                style={{ padding: '6px 13px', fontSize: 16 }}
                onClick={() => setFilter(g)}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="lists-sidebar-scroll">
            {filteredLists.map((list) => (
              <button
                key={list.id}
                type="button"
                className={`wordlist-card ${!isCreating && list.id === selectedList?.id ? 'selected' : ''}`}
                onClick={() => selectList(list)}
              >
                <div className="wordlist-card-top">
                  <span className="wordlist-card-name">{list.name}</span>
                  <span className="grade-tag">
                    {list.builtin ? list.grade : '我的'}
                  </span>
                </div>
                <div className="wordlist-card-meta">
                  <span>{list.words.length} 词</span>
                  {listHasAllPictures(list) ? (
                    <span className="pic-badge">全配图</span>
                  ) : (
                    <span>{list.unit}</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="glass-panel lists-editor">
          {isReadOnly && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 16px',
                borderRadius: 8,
                background: 'rgba(255, 210, 63, 0.1)',
                border: '1px solid rgba(255, 210, 63, 0.35)',
                fontSize: 16,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <IconLock size={17} />
                <span>内置词表受保护不能直接修改，可复制一份自由编辑。</span>
              </span>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '7px 16px', fontSize: 16 }}
                onClick={handleCloneBuiltin}
              >
                <IconCopy size={16} />
                <span>复制一份来改</span>
              </button>
            </div>
          )}

          <div className="editor-form-row">
            <div>
              <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 5 }}>
                词表名称
              </div>
              <input
                className="name-input"
                style={{ width: '100%' }}
                disabled={isReadOnly}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>

            <div>
              <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 5 }}>
                学段标签
              </div>
              <select
                className="name-input"
                style={{ width: '100%' }}
                disabled={isReadOnly}
                value={editGrade}
                onChange={(e) => setEditGrade(e.target.value as GradeLevel)}
              >
                {GRADES.map((g) => (
                  <option key={g} value={g} style={{ background: '#09112b' }}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 5 }}>
                单元备注
              </div>
              <input
                className="name-input"
                style={{ width: '100%' }}
                disabled={isReadOnly}
                value={editUnit}
                onChange={(e) => setEditUnit(e.target.value)}
              />
            </div>
          </div>

          <div className="editor-split">
            <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div style={{ fontSize: 15, color: 'var(--text-1)', marginBottom: 7 }}>
                批量粘贴（支持 Excel 两列、逗号、冒号或空格分隔，一行一词）
              </div>
              <textarea
                className="bulk-textarea"
                readOnly={isReadOnly}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'apple\t苹果\nbanana, 香蕉\nbrave 勇敢的'}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div style={{ fontSize: 15, color: 'var(--text-1)', marginBottom: 7 }}>
                实时解析预览（已识别 {parsedWords.length} 词）
              </div>
              <div className="preview-table-wrap">
                {parsedWords.map((w, idx) => (
                  <div key={`${w.en}-${idx}`} className="preview-word-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ color: 'var(--text-2)', width: 30 }}>
                        {idx + 1}.
                      </span>
                      {w.pic && (
                        <img
                          src={w.pic}
                          alt={w.en}
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 6,
                            background: '#fff',
                            objectFit: 'contain',
                          }}
                        />
                      )}
                      <strong style={{ color: '#fff' }}>{w.en}</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ color: '#93c5fd' }}>{w.zh}</span>
                      <button
                        type="button"
                        className="spelling-mini-btn"
                        aria-label={`朗读 ${w.en}`}
                        onClick={() => audioEngine.speakWord(w.en)}
                      >
                        <IconVolumeOn size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 17, color: '#86efac', fontWeight: 700 }}>
              {toast}
            </span>
            {!isReadOnly && (
              <div style={{ display: 'flex', gap: 12 }}>
                {!isCreating && (
                  <button
                    type="button"
                    className="btn-danger"
                    style={{ padding: '10px 22px', fontSize: 18 }}
                    onClick={handleDelete}
                  >
                    <IconTrash size={17} />
                    <span>删除</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '10px 30px', fontSize: 19 }}
                  onClick={handleSave}
                >
                  <IconCheck size={18} />
                  <span>保存词表</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="page-bottombar">
        <button
          type="button"
          className="btn-secondary"
          style={{ padding: '14px 34px', fontSize: 21 }}
          onClick={() => {
            audioEngine.playClick();
            onBack();
          }}
        >
          <IconBack size={20} />
          <span>返回</span>
        </button>
      </div>
    </div>
  );
};
