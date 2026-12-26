using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Net;
using System.Security.Cryptography;
using System.Text;

namespace Vincavo;
static class Program {
 [STAThread] static void Main(){ ApplicationConfiguration.Initialize(); Application.Run(new MainForm()); }
}
sealed class MainForm : Form {
 readonly WebView2 web = new(){Dock=DockStyle.Fill};
 readonly CookieContainer cookies = new();
 readonly HttpClient client;
 const string Local="https://vincavo.local", Remote="https://vincavo.netlify.app";
 readonly string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LMX","Vincavo");
 string CookieFile => Path.Combine(root,"session.dat");
 public MainForm(){
  Text="Vincavo — Gestão técnica"; Width=1360; Height=860; MinimumSize=new Size(780,560);
  Controls.Add(web);
  Directory.CreateDirectory(root);
  try {
   if(File.Exists(CookieFile)){
    string value=Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(CookieFile),null,DataProtectionScope.CurrentUser));
    cookies.Add(new Uri(Remote),new Cookie("vincavo_session",value,"/"){Secure=true,HttpOnly=true});
   }
  } catch { }
  client=new HttpClient(new HttpClientHandler{CookieContainer=cookies,AllowAutoRedirect=false}){Timeout=TimeSpan.FromSeconds(18)};
  Load+=async (_,_)=>await Start();
 }
 void SaveCookie(){
  try{
   string? value=cookies.GetCookies(new Uri(Remote))["vincavo_session"]?.Value;
   if(string.IsNullOrEmpty(value)){if(File.Exists(CookieFile))File.Delete(CookieFile);return;}
   var bytes=ProtectedData.Protect(Encoding.UTF8.GetBytes(value),null,DataProtectionScope.CurrentUser);
   File.WriteAllBytes(CookieFile,bytes);
  }catch{ }
 }
 async Task Start(){
  try{
   var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"WebView"));
   await web.EnsureCoreWebView2Async(env);
   var core=web.CoreWebView2;
   core.Settings.AreDevToolsEnabled=false;
   core.Settings.AreDefaultContextMenusEnabled=false;
   core.SetVirtualHostNameToFolderMapping("vincavo.local",Path.Combine(AppContext.BaseDirectory,"wwwroot"),CoreWebView2HostResourceAccessKind.Deny);
   core.NavigationStarting+=(_,e)=>{if(!e.Uri.StartsWith(Local+"/",StringComparison.OrdinalIgnoreCase))e.Cancel=true;};
   core.NewWindowRequested+=(_,e)=>{e.Handled=true;};
   core.AddWebResourceRequestedFilter(Local+"/api/*",CoreWebView2WebResourceContext.All);
   core.WebResourceRequested+=async (_,e)=>{
    var def=e.GetDeferral();
    try{
     var url=new Uri(e.Request.Uri);
     using var request=new HttpRequestMessage(new HttpMethod(e.Request.Method),Remote+url.PathAndQuery);
     if(e.Request.Content!=null){
      using var ms=new MemoryStream();await e.Request.Content.CopyToAsync(ms);
      request.Content=new ByteArrayContent(ms.ToArray());
      request.Content.Headers.ContentType=new System.Net.Http.Headers.MediaTypeHeaderValue("application/json");
     }
     using var response=await client.SendAsync(request);
     byte[] bytes=await response.Content.ReadAsByteArrayAsync();
     SaveCookie();
     string type=response.Content.Headers.ContentType?.ToString()??"application/json";
     e.Response=core.Environment.CreateWebResourceResponse(new MemoryStream(bytes),(int)response.StatusCode,response.ReasonPhrase??"Response","Content-Type: "+type+"\r\nCache-Control: no-store");
    }catch{
     var bytes=Encoding.UTF8.GetBytes("{\"error\":\"Sem conexão com o servidor.\"}");
     e.Response=core.Environment.CreateWebResourceResponse(new MemoryStream(bytes),503,"Unavailable","Content-Type: application/json");
    }finally{def.Complete();}
   };
   core.Navigate(Local+"/index.html#/app/dashboard");
  }catch(Exception e){MessageBox.Show("Não foi possível iniciar o Vincavo. Verifique o Microsoft Edge WebView2 Runtime.\n"+e.Message,"Vincavo");Close();}
 }
 protected override void Dispose(bool disposing){if(disposing){web.Dispose();client.Dispose();}base.Dispose(disposing);}
}
