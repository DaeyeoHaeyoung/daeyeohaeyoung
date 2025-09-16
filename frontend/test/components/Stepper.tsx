import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Colors from '@/constants/Theme';

interface StepperProps {
  steps: string[];
  currentStep: number;
  activeColor?: string;
  inactiveColor?: string;
  backgroundColor?: string;
}

export default function Stepper({
  steps,
  currentStep,
  activeColor = Colors.primary,
  inactiveColor = '#E5E7EB',
  backgroundColor = '#F9FAFB',
}: StepperProps) {
  return (
    <View style={[styles.progressContainer, { backgroundColor }]}>
      {steps.map((stepName, index) => (
        <View key={stepName} style={styles.progressStep}>
          <View
            style={[
              styles.progressDot,
              {
                backgroundColor:
                  index <= currentStep ? activeColor : inactiveColor,
              },
            ]}
          >
            <Text
              style={[
                styles.progressNumber,
                {
                  color: index <= currentStep ? 'white' : '#6B7280',
                },
              ]}
            >
              {index + 1}
            </Text>
          </View>
          <Text style={styles.progressLabel}>{stepName}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  progressStep: {
    alignItems: 'center',
    flex: 1,
  },
  progressDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressNumber: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressLabel: {
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center',
  },
});
