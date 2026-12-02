import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

class ApiException implements Exception {
  final String message;
  final int? statusCode;

  ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;
  String? _token;
  String _baseUrl = _defaultBaseUrl();

  static String _defaultBaseUrl() {
    if (!kIsWeb && Platform.isAndroid) {
      return 'http://10.0.2.2:8000';
    }
    return 'http://127.0.0.1:8000';
  }

  String get baseUrl => _baseUrl;
  String? get token => _token;

  void setBaseUrl(String url) {
    final cleaned = url.trim().replaceAll(RegExp(r'/+$'), '');
    if (cleaned.isNotEmpty) {
      _baseUrl = cleaned;
    }
  }

  void setToken(String? token) {
    _token = token;
  }

  String resolveUrl(String? path) {
    if (path == null || path.isEmpty) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    final normalized = path.startsWith('/') ? path : '/$path';
    return '$_baseUrl$normalized';
  }

  Map<String, String> _headers({bool jsonBody = true}) {
    final map = <String, String>{
      HttpHeaders.acceptHeader: 'application/json',
    };
    if (jsonBody) {
      map[HttpHeaders.contentTypeHeader] = 'application/json; charset=UTF-8';
    }
    if (_token != null && _token!.isNotEmpty) {
      map[HttpHeaders.authorizationHeader] = 'Bearer $_token';
    }
    return map;
  }

  dynamic _handleResponse(http.Response response) {
    final body = response.body;
    dynamic decoded;
    if (body.isNotEmpty) {
      try {
        decoded = jsonDecode(body);
      } catch (_) {
        decoded = body;
      }
    }

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return decoded;
    }

    String msg = 'Request failed (${response.statusCode})';
    if (decoded is Map<String, dynamic>) {
      final detail = decoded['detail'] ?? decoded['message'];
      if (detail is String && detail.isNotEmpty) {
        msg = detail;
      } else if (detail is List) {
        msg = detail.map((e) => e['msg']?.toString() ?? e.toString()).join(', ');
      }
    } else if (decoded is String && decoded.isNotEmpty) {
      msg = decoded;
    }
    throw ApiException(msg, statusCode: response.statusCode);
  }

  Future<dynamic> get(String path) async {
    try {
      final res = await _client
          .get(Uri.parse(resolveUrl(path)), headers: _headers(jsonBody: false))
          .timeout(const Duration(seconds: 12));
      return _handleResponse(res);
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException(
        'Cannot reach CampusBite server at $_baseUrl. Check Server URL on Login screen.',
      );
    }
  }

  Future<dynamic> post(String path, [Map<String, dynamic>? body]) async {
    try {
      final res = await _client
          .post(
            Uri.parse(resolveUrl(path)),
            headers: _headers(),
            body: body != null ? jsonEncode(body) : null,
          )
          .timeout(const Duration(seconds: 12));
      return _handleResponse(res);
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException(
        'Cannot reach CampusBite server at $_baseUrl. Check Server URL on Login screen.',
      );
    }
  }

  Future<dynamic> put(String path, Map<String, dynamic> body) async {
    try {
      final res = await _client
          .put(
            Uri.parse(resolveUrl(path)),
            headers: _headers(),
            body: jsonEncode(body),
          )
          .timeout(const Duration(seconds: 12));
      return _handleResponse(res);
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException('Unable to reach server at $_baseUrl.');
    }
  }

  Future<dynamic> patch(String path, Map<String, dynamic> body) async {
    try {
      final res = await _client
          .patch(
            Uri.parse(resolveUrl(path)),
            headers: _headers(),
            body: jsonEncode(body),
          )
          .timeout(const Duration(seconds: 12));
      return _handleResponse(res);
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException('Unable to reach server at $_baseUrl.');
    }
  }

  Future<dynamic> delete(String path) async {
    try {
      final res = await _client
          .delete(
            Uri.parse(resolveUrl(path)),
            headers: _headers(jsonBody: false),
          )
          .timeout(const Duration(seconds: 12));
      return _handleResponse(res);
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException('Unable to reach server at $_baseUrl.');
    }
  }

  Future<dynamic> sendMultipart(
    String method,
    String path,
    Map<String, String> fields,
  ) async {
    try {
      final req = http.MultipartRequest(method, Uri.parse(resolveUrl(path)));
      if (_token != null && _token!.isNotEmpty) {
        req.headers[HttpHeaders.authorizationHeader] = 'Bearer $_token';
      }
      req.fields.addAll(fields);
      final streamed = await req.send().timeout(const Duration(seconds: 15));
      final res = await http.Response.fromStream(streamed);
      return _handleResponse(res);
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException('Unable to reach server at $_baseUrl.');
    }
  }
}
