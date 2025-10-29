import React from 'react';
// {PasskeyAuthenticationResult} from 'react-native-passkey' not used
import {Passkey} from 'react-native-passkey';

import {View, Button, Text, StyleSheet, Alert, Platform} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';

const App = () => {
  const clientId: string = 'YOUR_CLIENT_ID';
  const clientSecret: string = 'YOUR_CLIENT_SECRET';
  const email: string = 'YOUR_EMAIL';
  const apiEndpoint: string = 'https://your-api-endpoint.example.com';
  const adminApiEndpoint: string = 'https://your-admin-endpoint.example.com';
  const tenantKey: string = 'YOUR_TENANT_KEY';

  const stdB64toUrlB64 = (s: string) => {
    return s.replace(/\+/g, '-').replace(/\//g, '_').replace(/\=+$/, '');
  };

  const urlB64toStdB64 = (base64RawURL: string) => {
    let base64Standard = base64RawURL.replace(/-/g, '+').replace(/_/g, '/');
    while (base64Standard.length % 4) {
      base64Standard += '=';
    }
    return base64Standard;
  };

  const handleRegisterPress = async () => {
    try {
      let user = await (
        await fetch(
          adminApiEndpoint +
            '/api/tenant/' +
            tenantKey +
            '/user/byEmail/' +
            email,
          {
            headers: {
              Authorization: 'Basic ' + btoa(clientId + ':' + clientSecret),
              ContentType: 'application/json',
            },
            method: 'GET',
          },
        )
      ).json();
      console.log(user);

      let token = await (
        await fetch(
          adminApiEndpoint +
            '/api/tenant/' +
            tenantKey +
            '/user/' +
            user.data.id +
            '/token',
          {
            headers: {
              Authorization: 'Basic ' + btoa(clientId + ':' + clientSecret),
              ContentType: 'application/json',
            },
            method: 'POST',
          },
        )
      ).json();

      let requestJson = await (
        await fetch(
          apiEndpoint +
            '/api/webauthn/' +
            tenantKey +
            '/registration/initialize',
          {
            headers: {
              Authorization: 'Bearer ' + token.data,
              ContentType: 'application/json',
            },
            method: 'POST',
          },
        )
      ).json();

      console.log(requestJson);

      if (Platform.OS === 'ios') {
        requestJson.publicKey.challenge = urlB64toStdB64(
          requestJson.publicKey.challenge,
        );
      }

      const result: PasskeyRegistrationResult = await Passkey.register(
        requestJson.publicKey,
      );
      result.id = stdB64toUrlB64(result.id);
      result.rawId = stdB64toUrlB64(result.rawId);
      result.response.clientDataJSON = stdB64toUrlB64(
        result.response.clientDataJSON,
      );
      result.response.attestationObject = stdB64toUrlB64(
        result.response.attestationObject,
      );
      result.type = 'public-key';
      console.log(result);
      let resp = await (
        await fetch(
          apiEndpoint + '/api/webauthn/' + tenantKey + '/registration/finalize',
          {
            headers: {
              Authorization: 'Bearer ' + token.data,
              ContentType: 'application/json',
            },
            method: 'POST',
            body: JSON.stringify(result),
          },
        )
      ).json();

      if (resp.success) {
        Alert.alert('Success');
      } else {
        Alert.alert('Error', resp.error);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleAuthenticatePress = async () => {
    try {
      let requestJson = await (
        await fetch(
          apiEndpoint +
            '/api/webauthn/' +
            tenantKey +
            '/authentication/initialize',
          {
            headers: {
              ContentType: 'application/json',
            },
            method: 'POST',
          },
        )
      ).json();

      if (Platform.OS === 'ios') {
        requestJson.publicKey.challenge = urlB64toStdB64(
          requestJson.publicKey.challenge,
        );
      }

      console.log(requestJson.publicKey);
      const result: PasskeyAuthResult = await Passkey.authenticate(
        requestJson.publicKey,
      );
      result.id = stdB64toUrlB64(result.id);
      result.rawId = stdB64toUrlB64(result.rawId);
      result.response.clientDataJSON = stdB64toUrlB64(
        result.response.clientDataJSON,
      );
      result.response.authenticatorData = stdB64toUrlB64(
        result.response.authenticatorData,
      );
      result.response.signature = stdB64toUrlB64(result.response.signature);
      result.response.userHandle = stdB64toUrlB64(result.response.userHandle);
      result.type = 'public-key';
      console.log(result);
      let resp = await (
        await fetch(
          apiEndpoint +
            '/api/webauthn/' +
            tenantKey +
            '/authentication/finalize',
          {
            headers: {
              ContentType: 'application/json',
            },
            method: 'POST',
            body: JSON.stringify(result),
          },
        )
      ).json();

      if (resp.success) {
        Alert.alert('Success', 'Token is sent to clipboard.');
        Clipboard.setString(resp.data);
      } else {
        Alert.alert('Error', resp.error);
      }
    } catch (error) {
      console.log(error);
    }
  };
  return (
    <View style={styles.container}>
      <Text>Passkey support: {Passkey.isSupported() ? 'true' : 'false'}</Text>
      <View style={styles.separator} />
      <Button title="Register" onPress={handleRegisterPress} />
      <View style={styles.separator} />
      <Button title="Authenticate" onPress={handleAuthenticatePress} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  separator: {
    marginVertical: 10,
  },
});

export default App;
