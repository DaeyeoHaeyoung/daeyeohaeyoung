import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import AppText from '@/components/AppText';

const Text = AppText;

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View style={styles.container}>
        <Text
          variant="title"
          weight="semibold"
          align="center"
          style={styles.text}
        >
          This screen doesn't exist.
        </Text>
        <Link href="/" style={styles.link}>
          <Text variant="body" weight="medium" color="brand">
            Go to home screen!
          </Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  text: {},
  link: {
    marginTop: 15,
    paddingVertical: 15,
  },
});
