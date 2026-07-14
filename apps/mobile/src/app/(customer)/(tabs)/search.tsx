import { StyleSheet, Text, View } from 'react-native'

export default function CustomerSearchScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Customer Search</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 20,
    fontWeight: '700',
  },
})
