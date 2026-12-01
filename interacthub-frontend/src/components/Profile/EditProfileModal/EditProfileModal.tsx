import { X, Save, Camera } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import ConfirmModal from './ConfirmModal';
import { updateMyProfile, uploadAvatar } from '../../../services/api/profileApi';
import type { IProfileResponseDto } from '../../../types/Profile';

const EditProfileModal = ({
  onClose,
  initialData,
  onSaved,
}: {
  onClose: () => void;
  initialData: IProfileResponseDto;
  onSaved?: (profile: IProfileResponseDto) => void;
}) => {
  const [data, setData] = useState<IProfileResponseDto>(initialData);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [error, setError] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);

  const avatarSrc = data.avatarUrl?.trim() ? data.avatarUrl : undefined;
  const isDirty = JSON.stringify(data) !== JSON.stringify(initialData);

  const handleAttemptClose = () => {
    if (isDirty) setShowConfirmClose(true);
    else onClose();
  };

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!showConfirmClose && modalRef.current && !modalRef.current.contains(e.target as Node)) {
        handleAttemptClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isDirty, showConfirmClose]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingAvatar(true);
      const { avatarUrl } = await uploadAvatar(file);
      setData((prev) => ({ ...prev, avatarUrl }));
    } catch {
      setError('Không tải lên được ảnh đại diện.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setError('');
      const updated = await updateMyProfile({
        displayName: data.displayName ?? undefined,
        bio: data.bio ?? undefined,
        dateOfBirth: data.dateOfBirth ? data.dateOfBirth.slice(0, 10) : null,
        gender: data.gender ?? undefined,
        address: data.address ?? undefined,
      });
      onSaved?.(updated);
      onClose();
    } catch {
      setError('Không lưu được profile. Vui lòng kiểm tra lại dữ liệu.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/60 z-9999 flex items-end sm:items-center justify-center sm:p-4 backdrop-blur-sm">
        <div
          ref={modalRef}
          className="bg-white w-full max-w-xl rounded-t-3xl sm:rounded-2xl h-[92vh] sm:h-auto sm:max-h-[90vh] overflow-hidden flex flex-col shadow-2xl transition-all"
        >
          <div className="p-4 border-b flex justify-between items-center sticky top-0 bg-white z-10">
            <h2 className="text-lg sm:text-xl font-black text-gray-900">Chỉnh sửa trang cá nhân</h2>
            <button
              onClick={handleAttemptClose}
              className="p-2 hover:bg-gray-100 rounded-full text-gray-500"
              aria-label="Đóng chỉnh sửa trang cá nhân"
              title="Đóng chỉnh sửa trang cá nhân"
            >
              <X size={24} />
            </button>
          </div>

          <div className="p-4 sm:p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
            <div className="relative mb-6">
              <div className="w-full h-28 sm:h-32 bg-linear-to-r from-blue-400 to-indigo-500 rounded-2xl overflow-hidden relative" />
              <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 sm:translate-x-0 sm:left-6">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-4 border-white overflow-hidden shadow-lg bg-white relative group">
                  {avatarSrc ? (
                    <img src={avatarSrc} className="w-full h-full object-cover" alt="avatar" />
                  ) : (
                    <div className="w-full h-full bg-gray-300" />
                  )}
                  <input
                    ref={avatarFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                  <button
                    type="button"
                    disabled={isUploadingAvatar}
                    onClick={() => avatarFileRef.current?.click()}
                    className="absolute inset-0 bg-black/30 flex items-center justify-center text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                    aria-label="Chỉnh sửa ảnh đại diện"
                    title="Chỉnh sửa ảnh đại diện"
                  >
                    <Camera size={16} />
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <label className="block text-xs sm:text-sm font-black text-gray-500 uppercase mb-2">Tên hiển thị</label>
              <input
                className="w-full p-4 border border-gray-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                value={data.displayName ?? ''}
                onChange={(e) => setData({ ...data, displayName: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-black text-gray-500 uppercase mb-2">Tiểu sử</label>
              <textarea
                className="w-full p-4 border border-gray-200 rounded-2xl h-24 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none"
                value={data.bio ?? ''}
                onChange={(e) => setData({ ...data, bio: e.target.value })}
                placeholder="Mô tả ngắn về bạn"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs sm:text-sm font-black text-gray-500 uppercase mb-2">Ngày sinh</label>
                <input
                  type="date"
                  className="w-full p-4 border border-gray-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  value={data.dateOfBirth ? data.dateOfBirth.slice(0, 10) : ''}
                  onChange={(e) => setData({ ...data, dateOfBirth: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-black text-gray-500 uppercase mb-2">Giới tính</label>
                <input
                  className="w-full p-4 border border-gray-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  value={data.gender ?? ''}
                  onChange={(e) => setData({ ...data, gender: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs sm:text-sm font-black text-gray-500 uppercase mb-2">Địa chỉ</label>
                <input
                  className="w-full p-4 border border-gray-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  value={data.address ?? ''}
                  onChange={(e) => setData({ ...data, address: e.target.value })}
                />
              </div>
            </div>

            {error && <p className="text-sm font-bold text-red-500">{error}</p>}
          </div>

          <div className="p-4 border-t bg-gray-50 flex gap-3 sticky bottom-0">
            <button
              type="button"
              onClick={handleAttemptClose}
              className="flex-1 py-3 bg-gray-200 rounded-xl font-bold text-gray-700 hover:bg-gray-300 active:scale-95 transition-all text-sm sm:text-base"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 disabled:bg-blue-800 shadow-lg shadow-blue-100 active:scale-95 transition-all text-sm sm:text-base"
            >
              <Save size={18} /> {isSaving ? 'Đang lưu...' : 'Lưu lại'}
            </button>
          </div>
        </div>
      </div>

      {showConfirmClose && <ConfirmModal onConfirm={onClose} onCancel={() => setShowConfirmClose(false)} />}
    </>
  );
};

export default EditProfileModal;
