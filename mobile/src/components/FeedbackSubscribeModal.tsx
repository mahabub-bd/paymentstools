import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DEFAULT_MOBILE_API_BASE, getMobileApiBase, setMobileApiBase } from '../api';
import { FONT } from '../fonts';
import { triggerHaptic, useAppTheme } from '../theme';
import { CloseIcon } from './AppIcons';
import { ActionButton, ErrorBanner, MonoInput, PillTabs } from './UiPrimitives';

interface FeedbackSubscribeModalProps {
  visible: boolean;
  onClose: () => void;
  activeToolId?: string | null;
}

export const FeedbackSubscribeModal = ({
  visible,
  onClose,
  activeToolId,
}: FeedbackSubscribeModalProps) => {
  const { colors, showToast } = useAppTheme();
  const [tab, setTab] = useState<'bug' | 'feedback' | 'subscribe'>('bug');
  const [apiBase, setApiBase] = useState(DEFAULT_MOBILE_API_BASE);
  const [showApiConfig, setShowApiConfig] = useState(false);

  // Report / Feedback state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [rating, setRating] = useState(5);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  // Subscribe state
  const [subEmail, setSubEmail] = useState('');
  const [subName, setSubName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    getMobileApiBase()
      .then((saved) => setApiBase(saved))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (visible) {
      setError('');
      setSuccessMsg('');
    }
  }, [visible, tab]);

  const cleanBase = apiBase.trim().replace(/\/+$/, '') || DEFAULT_MOBILE_API_BASE;

  const saveApiBase = async (val: string) => {
    setApiBase(val);
    await setMobileApiBase(val);
  };

  const handleSubmitReport = async () => {
    setError('');
    setSuccessMsg('');
    if (title.trim().length < 3) {
      setError('Enter a title (at least 3 characters).');
      return;
    }
    if (description.trim().length < 5) {
      setError('Enter details (at least 5 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${cleanBase}/api/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: tab === 'bug' ? 'bug' : 'feedback',
          title: title.trim(),
          description: description.trim(),
          toolId: activeToolId || undefined,
          severity: tab === 'bug' ? severity : 'low',
          rating: tab === 'feedback' ? rating : undefined,
          name: name.trim() || undefined,
          email: email.trim() || undefined,
          platform: 'mobile',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message || data.error;
        throw new Error(msg || `HTTP ${res.status}`);
      }
      setSuccessMsg(data.message || 'Submitted! Thank you.');
      showToast(tab === 'bug' ? 'Bug report sent' : 'Feedback sent', 'success');
      setTitle('');
      setDescription('');
    } catch (err) {
      setError(`Could not reach ${cleanBase}: ${(err as Error).message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubscribe = async () => {
    setError('');
    setSuccessMsg('');
    if (!subEmail.trim() || !subEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${cleanBase}/api/subscribers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: subEmail.trim(),
          name: subName.trim() || undefined,
          source: 'mobile',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message || data.error;
        throw new Error(msg || `HTTP ${res.status}`);
      }
      setSuccessMsg(data.message || 'Subscribed successfully!');
      showToast('Subscribed to updates', 'success');
      setSubEmail('');
      setSubName('');
    } catch (err) {
      setError(`Could not reach ${cleanBase}: ${(err as Error).message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(2, 6, 23, 0.55)', justifyContent: 'flex-end' }}>
        <SafeAreaView
          edges={['bottom']}
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 22,
            borderTopRightRadius: 22,
            maxHeight: '90%',
            borderTopWidth: 1,
            borderColor: colors.border,
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingVertical: 13,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: FONT.bold, fontSize: 15, color: colors.text }}>
                Bug Report, Feedback &amp; Updates
              </Text>
              <Text style={{ fontFamily: FONT.medium, fontSize: 11, color: colors.textMuted }}>
                {activeToolId ? `Active tool: ${activeToolId}` : 'Payment Workbench Community'}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: colors.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CloseIcon size={14} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }} keyboardShouldPersistTaps="handled">
            <PillTabs
              items={[
                { id: 'bug', label: 'Report Bug' },
                { id: 'feedback', label: 'Feedback' },
                { id: 'subscribe', label: 'Subscribe' },
              ]}
              active={tab}
              onChange={setTab}
            />

            {tab !== 'subscribe' ? (
              <>
                {tab === 'bug' ? (
                  <View style={{ gap: 6 }}>
                    <Text style={{ fontFamily: FONT.bold, fontSize: 11, color: colors.textMuted }}>SEVERITY</Text>
                    <PillTabs
                      items={[
                        { id: 'low', label: 'Low' },
                        { id: 'medium', label: 'Medium' },
                        { id: 'high', label: 'High' },
                        { id: 'critical', label: 'Critical' },
                      ]}
                      active={severity}
                      onChange={setSeverity}
                    />
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 }}>
                    <Text style={{ fontFamily: FONT.bold, fontSize: 12, color: colors.text }}>Rating ({rating}/5)</Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Pressable
                          key={s}
                          onPress={() => {
                            triggerHaptic(5);
                            setRating(s);
                          }}
                        >
                          <Text style={{ fontSize: 22, color: s <= rating ? '#F59E0B' : colors.borderStrong }}>★</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}

                <MonoInput
                  label={tab === 'bug' ? 'Bug Summary' : 'Feedback Title'}
                  value={title}
                  onChangeText={setTitle}
                  autoCapitalize="sentences"
                  placeholder={tab === 'bug' ? 'Short summary of the issue' : 'Feature idea or suggestion'}
                />
                <MonoInput
                  label="Details"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  autoCapitalize="sentences"
                  placeholder="Steps to reproduce or suggestions..."
                />
                <MonoInput
                  label="Your Name (optional)"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
                <MonoInput
                  label="Email (optional)"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="you@company.com"
                />
                <ActionButton
                  label={submitting ? 'Sending...' : tab === 'bug' ? 'Submit Bug Report' : 'Send Feedback'}
                  onPress={handleSubmitReport}
                  disabled={submitting}
                />
              </>
            ) : (
              <>
                <Text style={{ fontFamily: FONT.medium, fontSize: 12.5, color: colors.textSecondary, lineHeight: 18 }}>
                  Subscribe to get release notes whenever new ISO 8583, EMV, 3DS, or HSM tools ship.
                </Text>
                <MonoInput
                  label="Email Address"
                  value={subEmail}
                  onChangeText={setSubEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="engineer@bank.com"
                />
                <MonoInput
                  label="Name (optional)"
                  value={subName}
                  onChangeText={setSubName}
                  autoCapitalize="words"
                />
                <ActionButton
                  label={submitting ? 'Subscribing...' : 'Subscribe for Updates'}
                  onPress={handleSubscribe}
                  disabled={submitting}
                />
              </>
            )}

            {error ? <ErrorBanner message={error} /> : null}
            {successMsg ? (
              <View
                style={{
                  backgroundColor: colors.successSoft,
                  borderColor: colors.success,
                  borderWidth: 1,
                  borderRadius: 10,
                  padding: 10,
                }}
              >
                <Text style={{ fontFamily: FONT.bold, fontSize: 12, color: colors.success }}>{successMsg}</Text>
              </View>
            ) : null}

            {/* Collapsible Backend API URL config for local phone testing */}
            <Pressable
              onPress={() => setShowApiConfig((v) => !v)}
              style={{ alignSelf: 'flex-start', paddingVertical: 4 }}
            >
              <Text style={{ fontFamily: FONT.semibold, fontSize: 11, color: colors.textMuted }}>
                {showApiConfig ? '▲ Hide API Server URL' : `⚙ API Server: ${cleanBase}`}
              </Text>
            </Pressable>
            {showApiConfig && (
              <View style={{ gap: 6 }}>
                <MonoInput
                  label="NestJS Backend Base URL"
                  value={apiBase}
                  onChangeText={saveApiBase}
                  autoCapitalize="none"
                  placeholder="https://api.paybench.dev"
                />
                {cleanBase !== DEFAULT_MOBILE_API_BASE && (
                  <Pressable onPress={() => saveApiBase(DEFAULT_MOBILE_API_BASE)}>
                    <Text style={{ fontFamily: FONT.bold, fontSize: 11, color: colors.accent }}>
                      Reset to {DEFAULT_MOBILE_API_BASE}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
};
