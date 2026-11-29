
import React, { useState } from 'react';

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';

// BOUTON
export function Button({
  title,
  onPress,
  secondary = false,
  loading = false,
  disabled = false
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        secondary && styles.secondary,
        (disabled || loading) && { opacity: 0.6 }
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? '#20304D' : '#FFFFFF'} />
      ) : (
        <Text style={[styles.buttonText, secondary && styles.secondaryText]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

// CHAMP DE SAISIE
export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  multiline
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor="#9AA4B5"
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        multiline={multiline}
        style={[
          styles.input,
          multiline && {
            minHeight: 84,
            textAlignVertical: 'top'
          }
        ]}
        autoCapitalize={
          keyboardType === 'email-address' ? 'none' : 'sentences'
        }
      />
    </View>
  );
}

// CHAMP DE SÉLECTION
export function SelectField({
  label,
  value,
  onValueChange,
  options = [],
  placeholder = 'Sélectionner une option'
}) {
  const [visible, setVisible] = useState(false);

  const selectOption = (option) => {
    onValueChange(option);
    setVisible(false);
  };

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        onPress={() => setVisible(true)}
        style={styles.selectInput}
      >
        <Text
          style={[
            styles.selectText,
            !value && styles.placeholderText
          ]}
        >
          {value || placeholder}
        </Text>

        <Text style={styles.chevron}>⌄</Text>
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setVisible(false)}
          />

          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{label}</Text>
                <Text style={styles.modalSubtitle}>
                  Choisissez votre secteur d'activité
                </Text>
              </View>

              <Pressable
                onPress={() => setVisible(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeText}>✕</Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.optionsList}
            >
              {options.map((option, index) => {
                const selected = value === option;

                return (
                  <Pressable
                    key={`${option}-${index}`}
                    onPress={() => selectOption(option)}
                    style={[
                      styles.optionItem,
                      selected && styles.selectedOption
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        selected && styles.selectedOptionText
                      ]}
                    >
                      {option}
                    </Text>

                    {selected && (
                      <Text style={styles.checkmark}>✓</Text>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={() => setVisible(false)}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelButtonText}>Fermer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// STYLES
export const styles = StyleSheet.create({
  page: {
    flex: 1,
    padding: 22,
    backgroundColor: '#F5F7FB'
  },

  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#14213D',
    letterSpacing: -0.6
  },

  subtitle: {
    color: '#778399',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E9EDF4',
    marginTop: 16
  },

  label: {
    color: '#48556B',
    fontWeight: '700',
    fontSize: 13,
    marginBottom: 8
  },

  fieldWrap: {
    marginTop: 14
  },

  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E8F0',
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: '#17243D',
    fontSize: 15
  },

  button: {
    backgroundColor: '#3157D5',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    minHeight: 52
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15
  },

  secondary: {
    backgroundColor: '#EAF0FF'
  },

  secondaryText: {
    color: '#3157D5'
  },

  muted: {
    color: '#778399',
    fontSize: 13
  },

  // Sélecteur
  selectInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E8F0',
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },

  selectText: {
    color: '#17243D',
    fontSize: 15,
    flex: 1
  },

  placeholderText: {
    color: '#9AA4B5'
  },

  chevron: {
    color: '#778399',
    fontSize: 22,
    marginLeft: 10
  },

  // Fenêtre de sélection
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(10, 20, 40, 0.45)'
  },

  modalBackdrop: {
    ...StyleSheet.absoluteFillObject
  },

  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 30,
    maxHeight: '82%'
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18
  },

  modalTitle: {
    color: '#14213D',
    fontSize: 19,
    fontWeight: '800'
  },

  modalSubtitle: {
    color: '#778399',
    fontSize: 13,
    marginTop: 5
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F4F9',
    alignItems: 'center',
    justifyContent: 'center'
  },

  closeText: {
    color: '#48556B',
    fontSize: 16,
    fontWeight: '700'
  },

  optionsList: {
    marginBottom: 12
  },

  optionItem: {
    minHeight: 53,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F6'
  },

  selectedOption: {
    backgroundColor: '#EEF2FF',
    borderBottomColor: '#EEF2FF'
  },

  optionText: {
    color: '#344158',
    fontSize: 14,
    flex: 1
  },

  selectedOptionText: {
    color: '#3157D5',
    fontWeight: '800'
  },

  checkmark: {
    color: '#3157D5',
    fontSize: 18,
    fontWeight: '800',
    marginLeft: 10
  },

  cancelButton: {
    backgroundColor: '#F1F4F9',
    borderRadius: 13,
    padding: 15,
    alignItems: 'center'
  },

  cancelButtonText: {
    color: '#344158',
    fontWeight: '700',
    fontSize: 14
  }
});
