import { useEffect, useRef, useState } from 'react';
import { Calendar, Camera, Edit3, Plus, Trash2 } from 'lucide-react';
import { useCadence } from '../context/CadenceContext';
import { BottomSheet, ConfirmDialog, ImageWithFallback } from '../components/SharedUI';
import {
  ASSETS,
  compressImageToDataUrl,
  formatShortDate,
  formatTime12,
} from '../lib/defaults';
import { LIMITS } from '../lib/validation';
import type { JournalEntry, MealLog, ProgressPhoto } from '../types';

export function DailyJournalScreen() {
  const {
    settings,
    updateSettings,
    journals,
    saveJournalEntry,
    meals,
    addMeal,
    updateMeal,
    deleteMeal,
    progressPhotos,
    addProgressPhoto,
    updateProgressPhoto,
    deleteProgressPhoto,
    showToast,
  } = useCadence();

  const dateKey = settings.journalDate;
  const activeEntry = journals[dateKey] || {
    dateKey,
    gratitude1: '',
    gratitude2: '',
    gratitude3: '',
    passage: '',
    tomorrowNotes: '',
    weight: '',
    height: '',
  };

  const [draft, setDraft] = useState<JournalEntry>(activeEntry);
  const [saveLabel, setSaveLabel] = useState<'Saved' | 'Saving…'>('Saved');
  const saveTimerRef = useRef<number | null>(null);

  // Sync draft when date changes or remote loads while not actively editing
  useEffect(() => {
    setDraft(activeEntry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, activeEntry.gratitude1, activeEntry.gratitude2, activeEntry.gratitude3, activeEntry.passage, activeEntry.tomorrowNotes, activeEntry.weight, activeEntry.height]);

  const scheduleSave = (next: JournalEntry) => {
    setDraft(next);
    setSaveLabel('Saving…');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      await saveJournalEntry(next);
      setSaveLabel('Saved');
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  // Modals
  const [showDateSheet, setShowDateSheet] = useState(false);
  const [dateForm, setDateForm] = useState({
    journalDate: settings.journalDate,
    journalTime: settings.journalTime,
    journalDayNum: String(settings.journalDayNum),
  });

  const [showMealSheet, setShowMealSheet] = useState(false);
  const [editingMeal, setEditingMeal] = useState<MealLog | null>(null);
  const [mealForm, setMealForm] = useState({
    type: 'Breakfast',
    time: '08:00',
    name: '',
    notes: '',
    img: '',
  });

  const [showPhotoSheet, setShowPhotoSheet] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState<ProgressPhoto | null>(null);
  const [photoForm, setPhotoForm] = useState({
    label: '',
    tag: '',
    date: dateKey,
    time: '08:00',
    src: '',
    alt: '',
  });

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'meal' | 'photo';
    id: string;
    label: string;
  } | null>(null);

  const gratitudeCount = [draft.gratitude1, draft.gratitude2, draft.gratitude3].filter(
    (g) => g.trim().length > 0
  ).length;

  const dayMeals = meals.filter((m) => m.dateKey === dateKey);

  const handleSaveDateMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      journalDate: dateForm.journalDate,
      journalTime: dateForm.journalTime,
      journalDayNum: Math.max(1, Number(dateForm.journalDayNum) || 1),
    });
    setShowDateSheet(false);
    showToast('Journal date updated.', 'success');
  };

  const handleOpenNewMeal = () => {
    setEditingMeal(null);
    setMealForm({
      type: 'Snack',
      time: '16:00',
      name: '',
      notes: '',
      img: '',
    });
    setShowMealSheet(true);
  };

  const handleOpenEditMeal = (meal: MealLog) => {
    setEditingMeal(meal);
    setMealForm({
      type: meal.type,
      time: meal.time,
      name: meal.name,
      notes: meal.notes,
      img: meal.img,
    });
    setShowMealSheet(true);
  };

  const handleSaveMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealForm.name.trim()) {
      showToast('Enter a meal name.', 'error');
      return;
    }
    if (editingMeal) {
      await updateMeal(editingMeal.id, { ...mealForm, dateKey });
      showToast('Meal updated.', 'success');
    } else {
      await addMeal({ ...mealForm, dateKey });
      showToast('Meal logged.', 'success');
    }
    setShowMealSheet(false);
  };

  const handlePhotoFile = async (file: File | null) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 360, 0.72);
      if (dataUrl.length > LIMITS.photoSrc) {
        showToast('Compressed image is still too large. Try a simpler photo.', 'error');
        return;
      }
      setPhotoForm((s) => ({ ...s, src: dataUrl, alt: s.alt || file.name }));
    } catch {
      showToast('Could not read image file.', 'error');
    }
  };

  const handleOpenNewPhoto = () => {
    setEditingPhoto(null);
    setPhotoForm({
      label: `Day ${settings.journalDayNum}`,
      tag: 'Check-in',
      date: dateKey,
      time: settings.journalTime,
      src: ASSETS.progressToday,
      alt: 'Progress check-in photo',
    });
    setShowPhotoSheet(true);
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoForm.label.trim() || !photoForm.src) {
      showToast('Add a label and image.', 'error');
      return;
    }
    if (editingPhoto) {
      await updateProgressPhoto(editingPhoto.id, photoForm);
      showToast('Photo updated.', 'success');
    } else {
      await addProgressPhoto(photoForm);
      showToast('Progress photo added.', 'success');
    }
    setShowPhotoSheet(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#5C666E] dark:text-[#98A2AB] uppercase tracking-wider">
            Reflection &amp; Body Log · {saveLabel}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
            Daily Journal
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setDateForm({
              journalDate: settings.journalDate,
              journalTime: settings.journalTime,
              journalDayNum: String(settings.journalDayNum),
            });
            setShowDateSheet(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-white dark:bg-[#1B2023] px-3.5 py-2 text-xs font-semibold cursor-pointer hover:bg-[#EEF3F7] dark:hover:bg-[#23292D] shrink-0"
        >
          <Calendar className="w-4 h-4 text-[#006875] dark:text-[#7BD4E4]" />
          <span>
            {formatShortDate(settings.journalDate)} · {formatTime12(settings.journalTime)} · Day{' '}
            {settings.journalDayNum}
          </span>
        </button>
      </header>

      {/* Main 2-column grid on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Gratitude + Reflection */}
        <div className="lg:col-span-2 space-y-4">
          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">3 Gratitudes</h2>
              <span className="font-mono text-xs text-[#006875] dark:text-[#7BD4E4] tabular-nums">
                {gratitudeCount} / 3
              </span>
            </div>
            {(['gratitude1', 'gratitude2', 'gratitude3'] as const).map((field, idx) => (
              <input
                key={field}
                type="text"
                value={draft[field]}
                onChange={(e) => scheduleSave({ ...draft, [field]: e.target.value })}
                placeholder={`${idx + 1}. Something you appreciate today…`}
                className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3.5 py-2.5 text-sm"
              />
            ))}
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold">What I did today</h2>
            <textarea
              rows={5}
              value={draft.passage}
              onChange={(e) => scheduleSave({ ...draft, passage: e.target.value })}
              placeholder="Write honestly about your wins, energy, and lessons…"
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3.5 py-3 text-sm leading-relaxed"
            />
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold">Notes for tomorrow</h2>
            <textarea
              rows={3}
              value={draft.tomorrowNotes}
              onChange={(e) => scheduleSave({ ...draft, tomorrowNotes: e.target.value })}
              placeholder="Prep clothes, top P1 sprint, bedtime anchor…"
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3.5 py-3 text-sm leading-relaxed"
            />
          </section>
        </div>

        {/* Right column: Body stats + Progress photos */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-4 block">
              <span className="text-xs text-[#5C666E] dark:text-[#98A2AB]">Weight (kg)</span>
              <input
                type="text"
                value={draft.weight}
                onChange={(e) => scheduleSave({ ...draft, weight: e.target.value })}
                placeholder="68.4"
                className="mt-1 w-full bg-transparent font-mono text-2xl font-bold tabular-nums focus:outline-none"
              />
            </label>
            <label className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-4 block">
              <span className="text-xs text-[#5C666E] dark:text-[#98A2AB]">Height (cm)</span>
              <input
                type="text"
                value={draft.height}
                onChange={(e) => scheduleSave({ ...draft, height: e.target.value })}
                placeholder="174"
                className="mt-1 w-full bg-transparent font-mono text-2xl font-bold tabular-nums focus:outline-none"
              />
            </label>
          </div>

          <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Progress Photos</h2>
              <button
                type="button"
                onClick={handleOpenNewPhoto}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#006875] dark:text-[#7BD4E4] cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {progressPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="rounded-xl overflow-hidden border border-[#DCE5EB] dark:border-[#2F363C] bg-[#F6FAFD] dark:bg-[#121619]"
                >
                  <div className="aspect-[3/4] relative">
                    <ImageWithFallback
                      src={photo.src}
                      alt={photo.alt || photo.label}
                      className="w-full h-full object-cover"
                      fallbackLabel={photo.label}
                    />
                  </div>
                  <div className="p-2 flex items-center justify-between gap-1">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{photo.label}</p>
                      <p className="text-[10px] text-[#5C666E] truncate">{photo.tag || photo.date}</p>
                    </div>
                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPhoto(photo);
                          setPhotoForm({
                            label: photo.label,
                            tag: photo.tag,
                            date: photo.date,
                            time: photo.time,
                            src: photo.src,
                            alt: photo.alt,
                          });
                          setShowPhotoSheet(true);
                        }}
                        className="p-1 text-[#5C666E] hover:text-[#00477D] cursor-pointer"
                        aria-label="Edit photo"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({ kind: 'photo', id: photo.id, label: photo.label })
                        }
                        className="p-1 text-[#5C666E] hover:text-[#BA1A1A] cursor-pointer"
                        aria-label="Delete photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {progressPhotos.length === 0 && (
              <p className="text-xs text-center text-[#5C666E] py-4">
                No progress photos added yet.
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Meal Log Section */}
      <section className="rounded-2xl bg-white dark:bg-[#1B2023] border border-[#DCE5EB] dark:border-[#2F363C] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">Meal Log</h2>
            <p className="text-xs text-[#5C666E] dark:text-[#98A2AB]">
              {dayMeals.length} meal{dayMeals.length === 1 ? '' : 's'} logged for {dateKey}
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenNewMeal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add meal
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {dayMeals.map((meal) => (
            <article
              key={meal.id}
              className="rounded-xl border border-[#E5EDF2] dark:border-[#2C3338] p-3 flex items-center gap-3"
            >
              <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                <ImageWithFallback
                  src={meal.img}
                  alt={meal.name}
                  className="w-full h-full object-cover"
                  fallbackLabel={meal.type}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-mono text-[#006875] dark:text-[#7BD4E4]">
                  {meal.type} · {formatTime12(meal.time)}
                </p>
                <h3 className="text-sm font-semibold truncate">{meal.name}</h3>
                {meal.notes && (
                  <p className="text-xs text-[#5C666E] dark:text-[#98A2AB] truncate">
                    {meal.notes}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenEditMeal(meal)}
                  className="p-1.5 text-[#5C666E] hover:text-[#00477D] cursor-pointer"
                  aria-label="Edit meal"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ kind: 'meal', id: meal.id, label: meal.name })}
                  className="p-1.5 text-[#5C666E] hover:text-[#BA1A1A] cursor-pointer"
                  aria-label="Delete meal"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
        {dayMeals.length === 0 && (
          <p className="text-sm text-center text-[#5C666E] py-4">
            No meals logged for this day yet.
          </p>
        )}
      </section>

      {/* Sheets */}
      <BottomSheet open={showDateSheet} title="Journal Date & Day" onClose={() => setShowDateSheet(false)}>
        <form onSubmit={handleSaveDateMeta} className="space-y-3.5">
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Date</span>
            <input
              type="date"
              value={dateForm.journalDate}
              onChange={(e) => setDateForm((s) => ({ ...s, journalDate: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Time</span>
              <input
                type="time"
                value={dateForm.journalTime}
                onChange={(e) => setDateForm((s) => ({ ...s, journalTime: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">Day number</span>
              <input
                type="number"
                min={1}
                value={dateForm.journalDayNum}
                onChange={(e) => setDateForm((s) => ({ ...s, journalDayNum: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowDateSheet(false)} className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2 text-sm cursor-pointer">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2 text-sm font-semibold cursor-pointer">Save</button>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet
        open={showMealSheet}
        title={editingMeal ? 'Edit meal' : 'Log meal'}
        onClose={() => setShowMealSheet(false)}
      >
        <form onSubmit={handleSaveMeal} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Type (Breakfast, Lunch...)"
              value={mealForm.type}
              onChange={(e) => setMealForm((s) => ({ ...s, type: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            />
            <input
              type="time"
              value={mealForm.time}
              onChange={(e) => setMealForm((s) => ({ ...s, time: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Meal name"
            value={mealForm.name}
            onChange={(e) => setMealForm((s) => ({ ...s, name: e.target.value }))}
            className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
          />
          <input
            type="text"
            placeholder="Notes (protein, calories, ingredients)"
            value={mealForm.notes}
            onChange={(e) => setMealForm((s) => ({ ...s, notes: e.target.value }))}
            className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2.5 text-sm"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowMealSheet(false)} className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2 text-sm cursor-pointer">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2 text-sm font-semibold cursor-pointer">Save</button>
          </div>
        </form>
      </BottomSheet>

      <BottomSheet
        open={showPhotoSheet}
        title={editingPhoto ? 'Edit progress photo' : 'Add progress photo'}
        onClose={() => setShowPhotoSheet(false)}
      >
        <form onSubmit={handleSavePhoto} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Label (e.g. Day 14)"
              value={photoForm.label}
              onChange={(e) => setPhotoForm((s) => ({ ...s, label: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Tag (e.g. Start)"
              value={photoForm.tag}
              onChange={(e) => setPhotoForm((s) => ({ ...s, tag: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={photoForm.date}
              onChange={(e) => setPhotoForm((s) => ({ ...s, date: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            />
            <input
              type="time"
              value={photoForm.time}
              onChange={(e) => setPhotoForm((s) => ({ ...s, time: e.target.value }))}
              className="w-full rounded-xl border border-[#DCE5EB] dark:border-[#343B40] bg-[#F6FAFD] dark:bg-[#121619] px-3 py-2 text-sm"
            />
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#42474E] dark:text-[#A1AAB2]">
              Upload image (auto-compressed for Firebase)
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handlePhotoFile(e.target.files?.[0] || null)}
              className="mt-1.5 w-full text-xs"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowPhotoSheet(false)} className="rounded-xl border border-[#DCE5EB] dark:border-[#343B40] px-4 py-2 text-sm cursor-pointer">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#00477D] dark:bg-[#A1C9FF] text-white dark:text-[#00325B] px-5 py-2 text-sm font-semibold cursor-pointer">Save</button>
          </div>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.kind || 'item'}?`}
        message={`Remove "${deleteTarget?.label || ''}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            if (deleteTarget.kind === 'meal') await deleteMeal(deleteTarget.id);
            if (deleteTarget.kind === 'photo') await deleteProgressPhoto(deleteTarget.id);
            showToast('Deleted.', 'info');
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
