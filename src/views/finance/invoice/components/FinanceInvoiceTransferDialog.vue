<template>
  <transition name="modal-fade">
    <div
      v-if="visible"
      class="invoice-transfer-mask"
      @click.self="handleClose"
    >
      <div class="invoice-transfer-panel" @click.stop>
        <div class="invoice-transfer-header">
          <div class="invoice-transfer-title">移交</div>
          <el-button size="small" class="invoice-transfer-close" @click="handleClose">关闭</el-button>
        </div>
        <div class="invoice-transfer-body">
          <el-form
            ref="transferForm"
            :model="form"
            :rules="rules"
            label-width="80px"
            size="small"
            class="invoice-transfer-form"
          >
            <div class="form-fields-container list-query-panel">
              <el-form-item label="单号">
                <el-input :value="billNosText" disabled class="apply-query-input apply-query-field" />
              </el-form-item>
              <el-form-item label="移交人" prop="transferUserKey">
                <el-select
                  v-model="form.transferUserKey"
                  filterable
                  clearable
                  placeholder="请选择移交人"
                  class="apply-query-field"
                >
                  <el-option
                    v-for="u in userOptions"
                    :key="u.userId"
                    :label="displayUser(u)"
                    :value="String(u.userId)"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="移交日期" prop="transferDate">
                <el-date-picker
                  v-model="form.transferDate"
                  type="date"
                  value-format="yyyy-MM-dd"
                  placeholder="请选择移交日期"
                  clearable
                  class="apply-query-date apply-query-field"
                  :append-to-body="false"
                  popper-class="invoice-transfer-datepicker"
                />
              </el-form-item>
              <el-form-item label="移交状态" prop="transferStatus">
                <el-select
                  v-model="form.transferStatus"
                  placeholder="请选择移交状态"
                  class="apply-query-field"
                >
                  <el-option label="未移交" :value="0" />
                  <el-option label="已移交" :value="1" />
                </el-select>
              </el-form-item>
            </div>
          </el-form>
          <div class="invoice-transfer-footer">
            <el-button size="small" icon="el-icon-close" class="spd-btn spd-btn--secondary" @click="handleClose">取 消</el-button>
            <el-button
              type="primary"
              size="small"
              icon="el-icon-check"
              class="spd-btn spd-btn--primary"
              :loading="saving"
              @click="handleSave"
            >保 存</el-button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
export default {
  name: "FinanceInvoiceTransferDialog",
  props: {
    visible: { type: Boolean, default: false },
    billNos: { type: Array, default: () => [] },
    userOptions: { type: Array, default: () => [] },
    saving: { type: Boolean, default: false },
    value: {
      type: Object,
      default: () => ({
        transferUserKey: "",
        transferDate: "",
        transferStatus: 1
      })
    }
  },
  data() {
    return {
      form: {
        transferUserKey: "",
        transferDate: "",
        transferStatus: 1
      },
      rules: {
        transferUserKey: [{ required: true, message: "请选择移交人", trigger: "change" }],
        transferDate: [{ required: true, message: "请选择移交日期", trigger: "change" }],
        transferStatus: [{ required: true, message: "请选择移交状态", trigger: "change" }]
      }
    };
  },
  computed: {
    billNosText() {
      const list = (this.billNos || []).filter(Boolean);
      if (!list.length) return "--";
      return list.join("、");
    }
  },
  watch: {
    visible(val) {
      if (val) {
        this.syncFormFromValue();
        this.$nextTick(() => {
          if (this.$refs.transferForm) this.$refs.transferForm.clearValidate();
        });
      }
    },
    value: {
      deep: true,
      handler() {
        if (this.visible) this.syncFormFromValue();
      }
    }
  },
  methods: {
    displayUser(u) {
      if (!u) return "";
      return u.nickName || u.userName || String(u.userId || "");
    },
    syncFormFromValue() {
      const src = this.value || {};
      this.form = {
        transferUserKey: src.transferUserKey != null ? String(src.transferUserKey) : "",
        transferDate: src.transferDate || "",
        transferStatus: src.transferStatus != null ? Number(src.transferStatus) : 1
      };
    },
    handleClose() {
      this.$emit("update:visible", false);
      this.$emit("close");
    },
    handleSave() {
      this.$refs.transferForm.validate((valid) => {
        if (!valid) return;
        const user = (this.userOptions || []).find((u) => String(u.userId) === String(this.form.transferUserKey));
        this.$emit("save", {
          transferUserKey: this.form.transferUserKey,
          transferBy: user ? (user.userName || String(user.userId)) : "",
          transferByName: user ? (user.nickName || user.userName || "") : "",
          transferDate: this.form.transferDate,
          transferStatus: Number(this.form.transferStatus)
        });
      });
    }
  }
};
</script>

<style lang="scss">
html body .app-container.finance-invoice-page .invoice-transfer-mask {
  position: absolute;
  left: -8px;
  right: -8px;
  top: -8px;
  bottom: -8px;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  background: rgba(15, 23, 42, 0.28);
  overflow: auto;
}

html body .app-container.finance-invoice-page .invoice-transfer-panel {
  width: 400px;
  max-width: calc(100% - 32px);
  height: auto;
  max-height: calc(100% - 48px);
  margin: 0;
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.2);
  overflow: visible;
  box-sizing: border-box;
}

html body .app-container.finance-invoice-page .invoice-transfer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  min-height: 40px;
  border-bottom: 1px solid #ebeef5;
  background: #ebeef5;
  border-radius: 8px 8px 0 0;
  flex-shrink: 0;
  box-sizing: border-box;
}

html body .app-container.finance-invoice-page .invoice-transfer-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
  padding-left: 8px;
}

html body .app-container.finance-invoice-page .invoice-transfer-close {
  border: none;
  background: transparent;
}

html body .app-container.finance-invoice-page .invoice-transfer-close:hover,
html body .app-container.finance-invoice-page .invoice-transfer-close:focus {
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

html body .app-container.finance-invoice-page .invoice-transfer-body {
  padding: 16px 20px 18px;
  box-sizing: border-box;
}

html body .app-container.finance-invoice-page .invoice-transfer-footer {
  margin-top: 12px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
}

html body .app-container.finance-invoice-page .invoice-transfer-panel .apply-query-field,
html body .app-container.finance-invoice-page .invoice-transfer-panel .apply-query-input,
html body .app-container.finance-invoice-page .invoice-transfer-panel .el-date-editor.apply-query-date,
html body .app-container.finance-invoice-page .invoice-transfer-panel .el-select.apply-query-field {
  width: 170px !important;
}

html body .app-container.finance-invoice-page .invoice-transfer-panel .el-form-item {
  margin-bottom: 12px;
}

html body .app-container.finance-invoice-page .invoice-transfer-panel .el-form-item:last-child {
  margin-bottom: 0;
}

html body .app-container.finance-invoice-page .invoice-transfer-panel .el-input__inner,
html body .app-container.finance-invoice-page .invoice-transfer-panel .el-date-editor.el-input .el-input__inner {
  height: 32px !important;
  min-height: 32px !important;
  line-height: 32px !important;
}

html body .app-container.finance-invoice-page .invoice-transfer-panel .el-picker-panel,
.invoice-transfer-datepicker {
  z-index: 40 !important;
}
</style>
