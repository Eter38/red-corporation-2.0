async function boot(){
  try {
    setup();

    if(!supabase){
      setAuthMessage(
        "Supabase não carregado. Verifique a biblioteca no index.html."
      );
      console.error("Supabase não inicializado.");
      return;
    }

    const {data,error}=await supabase.auth.getSession();

    if(error) throw error;

    if(data.session){
      state.user=data.session.user;
      state.cloud=true;
      await loadCloud();
      showApp();
      return;
    }

    supabase.auth.onAuthStateChange(async(event,session)=>{
      if(session && !state.user){
        state.user=session.user;
        state.cloud=true;
        await loadCloud();
        showApp();
      }
    });

    $("#connection-status").textContent="SUPABASE DISPONÍVEL";

  }catch(error){
    console.error("Erro ao iniciar:",error);
    setAuthMessage("Erro ao iniciar: "+error.message);
  }
}

boot();
