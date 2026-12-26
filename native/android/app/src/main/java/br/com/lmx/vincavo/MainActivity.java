package br.com.lmx.vincavo;

import android.Manifest;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.net.Uri;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

public class MainActivity extends Activity {
 private WebView web;
 private LocalDb db;
 private ValueCallback<Uri[]> chooser;
 private PermissionRequest pendingCamera;
 private GeolocationPermissions.Callback pendingLocation;
 private String locationOrigin;
 private static final String ORIGIN="https://appassets.androidplatform.net";
 private static final int CAMERA=41,LOCATION=42,FILES=43;
 @Override public void onCreate(Bundle b){
  super.onCreate(b);db=new LocalDb();web=new WebView(this);
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setDatabaseEnabled(true);
  web.getSettings().setAllowFileAccess(false);
  web.getSettings().setAllowContentAccess(false);
  web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.addJavascriptInterface(new Bridge(),"VincavoNative");
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    return !r.getUrl().toString().startsWith(ORIGIN+"/");
   }
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String url=r.getUrl().toString();
    if(!url.startsWith(ORIGIN+"/"))return new WebResourceResponse("text/plain","UTF-8",null);
    String path=r.getUrl().getPath();if(path==null||path.equals("/"))path="/index.html";
    if(path.contains(".."))return new WebResourceResponse("text/plain","UTF-8",null);
    if(path.startsWith("/api/files/")){
     try{return new WebResourceResponse("application/octet-stream","UTF-8",requestFile(path));}
     catch(Exception e){return new WebResourceResponse("text/plain","UTF-8",null);}
    }
    try{
     String ext=path.substring(path.lastIndexOf('.')+1);
     String mime=switch(ext){case "html"->"text/html";case "js"->"text/javascript";case "css"->"text/css";case "json","webmanifest"->"application/json";case "png"->"image/png";case "webp"->"image/webp";case "svg"->"image/svg+xml";case "ttf"->"font/ttf";default->"text/plain";};
     return new WebResourceResponse(mime,"UTF-8",getAssets().open(path.substring(1)));
    }catch(Exception e){return new WebResourceResponse("text/plain","UTF-8",null);}
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;
    try{startActivityForResult(p.createIntent(),FILES);return true;}catch(Exception e){chooser=null;return false;}
   }
   @Override public void onPermissionRequest(PermissionRequest r){
    if(!r.getOrigin().toString().startsWith(ORIGIN+"/")){r.deny();return;}
    if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
    else{pendingCamera=r;requestPermissions(new String[]{Manifest.permission.CAMERA},CAMERA);}
   }
   @Override public void onGeolocationPermissionsShowPrompt(String origin,GeolocationPermissions.Callback cb){
    if(!origin.startsWith(ORIGIN)){cb.invoke(origin,false,false);return;}
    locationOrigin=origin;pendingLocation=cb;
    requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},LOCATION);
   }
  });
  setContentView(web);web.loadUrl(ORIGIN+"/index.html");
 }
 @Override public void onRequestPermissionsResult(int code,String[] p,int[] grants){
  super.onRequestPermissionsResult(code,p,grants);
  boolean yes=grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED;
  if(code==CAMERA&&pendingCamera!=null){if(yes)pendingCamera.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else pendingCamera.deny();pendingCamera=null;}
  if(code==LOCATION&&pendingLocation!=null){pendingLocation.invoke(locationOrigin,yes,false);pendingLocation=null;}
 }
 @Override protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  if(code==FILES&&chooser!=null){chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));chooser=null;}
 }
 private byte[] readBytes(InputStream in)throws IOException{try(in){ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);return out.toByteArray();}}
 private HttpsURLConnection connect(String path,String method)throws Exception{
  String origin=BuildConfig.API_ORIGIN;
  if(!origin.startsWith("https://")||!path.startsWith("/api/")||path.contains(".."))throw new IOException("Origem inválida");
  HttpsURLConnection c=(HttpsURLConnection)new URL(origin+path).openConnection();
  c.setInstanceFollowRedirects(false);c.setConnectTimeout(15000);c.setReadTimeout(25000);c.setRequestMethod(method);
  String token=db.get("session");if(token!=null)c.setRequestProperty("Authorization","Bearer "+token);
  return c;
 }
 private InputStream requestFile(String path)throws Exception{
  HttpsURLConnection c=connect(path,"GET");if(c.getResponseCode()!=200)throw new IOException();return c.getInputStream();
 }
 public class Bridge {
  @JavascriptInterface public String request(String path,String method,String body){
   JSONObject out=new JSONObject();
   try{
    HttpsURLConnection c=connect("/api/"+path,method);
    if(method.equals("POST")){c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");try(OutputStream os=c.getOutputStream()){os.write(body.getBytes(StandardCharsets.UTF_8));}}
    int status=c.getResponseCode();
    if(path.equals("login")&&status==200){String cookie=c.getHeaderField("Set-Cookie");if(cookie!=null){String token=cookie.split(";")[0].split("=",2)[1];db.put("session",token);}}
    if(path.equals("logout"))db.delete("session");
    InputStream in=status>=400?c.getErrorStream():c.getInputStream();
    String text=in==null?"{}":new String(readBytes(in),StandardCharsets.UTF_8);
    out.put("status",status);out.put("data",new JSONObject(text));
   }catch(Exception e){try{out.put("network",true);}catch(Exception ignored){}}
   return out.toString();
  }
  @JavascriptInterface public void putLocal(String key,String value){if(key.equals("snapshot")||key.equals("queue"))db.put(key,value);}
  @JavascriptInterface public String getLocal(String key){return db.get(key);}
  @JavascriptInterface public void clearLocal(){db.delete("snapshot");db.delete("queue");db.delete("session");}
 }
 private class LocalDb extends SQLiteOpenHelper {
  LocalDb(){super(MainActivity.this,"vincavo.db",null,1);}
  public void onCreate(SQLiteDatabase d){d.execSQL("CREATE TABLE kv (k TEXT PRIMARY KEY,v TEXT NOT NULL)");}
  public void onUpgrade(SQLiteDatabase d,int a,int b){}
  SecretKey key()throws Exception{
   KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
   if(!ks.containsAlias("vincavo-local")){
    KeyGenerator g=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
    g.init(new KeyGenParameterSpec.Builder("vincavo-local",KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());g.generateKey();
   }
   return (SecretKey)ks.getKey("vincavo-local",null);
  }
  void put(String k,String v){try{
   Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());
   byte[] encrypted=c.doFinal(v.getBytes(StandardCharsets.UTF_8)),iv=c.getIV(),all=new byte[iv.length+encrypted.length];
   System.arraycopy(iv,0,all,0,iv.length);System.arraycopy(encrypted,0,all,iv.length,encrypted.length);
   getWritableDatabase().execSQL("INSERT OR REPLACE INTO kv(k,v) VALUES(?,?)",new Object[]{k,Base64.encodeToString(all,Base64.NO_WRAP)});
  }catch(Exception ignored){}}
  String get(String k){try(Cursor r=getReadableDatabase().rawQuery("SELECT v FROM kv WHERE k=?",new String[]{k})){
   if(!r.moveToFirst())return null;byte[] all=Base64.decode(r.getString(0),Base64.NO_WRAP),iv=java.util.Arrays.copyOfRange(all,0,12);
   Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,iv));return new String(c.doFinal(all,12,all.length-12),StandardCharsets.UTF_8);
  }catch(Exception e){return null;}}
  void delete(String k){getWritableDatabase().delete("kv","k=?",new String[]{k});}
 }
}
