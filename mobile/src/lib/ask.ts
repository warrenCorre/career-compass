import { Alert, Platform } from 'react-native';

type Question = {
  title: string;
  text: string;
  /** What the button that goes on does, such as "Start over". */
  yes: string;
  no?: string;
  /** Something is lost when they go on. */
  danger?: boolean;
};

/** A yes or no question, in the phone's own dialog. */
export function ask({ title, text, yes, no = 'Cancel', danger }: Question): Promise<boolean> {
  // Browsers, where we only look at screens, don't have that dialog.
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${text}`));
  return new Promise((resolve) => {
    Alert.alert(
      title,
      text,
      [
        { text: no, style: 'cancel', onPress: () => resolve(false) },
        { text: yes, style: danger ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
